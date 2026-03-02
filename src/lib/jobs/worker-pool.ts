/**
 * Worker Thread Pool Manager
 * Manages CPU-intensive tasks using Node.js worker threads
 */

import { Worker } from 'worker_threads';
import { join } from 'path';
import { logger } from '@/lib/utils/logger';
import { cpus } from 'os';

const WORKER_POOL_SIZE = Math.min(cpus().length - 1, 4); // Leave 1 CPU for main thread

interface WorkerTask<T> {
  workerPath: string;
  data: T;
  timeout?: number;
}

class WorkerPool {
  private workers: Map<string, Worker[]> = new Map();
  private availableWorkers: Map<string, Worker[]> = new Map();
  private maxWorkers: number;

  constructor(maxWorkers: number = WORKER_POOL_SIZE) {
    this.maxWorkers = maxWorkers;
  }

  /**
   * Execute task in worker thread
   */
  async execute<TInput, TOutput>(task: WorkerTask<TInput>): Promise<TOutput> {
    const { workerPath, data, timeout = 30000 } = task;

    return new Promise((resolve, reject) => {
      const worker = this.getAvailableWorker(workerPath);

      const timeoutId = setTimeout(() => {
        worker.terminate();
        reject(new Error(`Worker task timed out after ${timeout}ms`));
      }, timeout);

      worker.once(
        'message',
        (result: { success: boolean; result?: TOutput; error?: string }) => {
          clearTimeout(timeoutId);
          this.releaseWorker(workerPath, worker);

          if (result.success && result.result !== undefined) {
            resolve(result.result);
          } else {
            reject(new Error(result.error || 'Worker task failed'));
          }
        }
      );

      worker.once('error', error => {
        clearTimeout(timeoutId);
        this.releaseWorker(workerPath, worker);
        logger.error('Worker error:', error);
        reject(error);
      });

      worker.once('exit', code => {
        if (code !== 0) {
          clearTimeout(timeoutId);
          logger.error(`Worker stopped with exit code ${code}`);
          reject(new Error(`Worker stopped with exit code ${code}`));
        }
      });

      worker.postMessage(data);
    });
  }

  /**
   * Get or create available worker
   */
  private getAvailableWorker(workerPath: string): Worker {
    const available = this.availableWorkers.get(workerPath) || [];

    if (available.length > 0) {
      const worker = available.pop()!;
      this.availableWorkers.set(workerPath, available);
      return worker;
    }

    // Create new worker if under limit
    const allWorkers = this.workers.get(workerPath) || [];
    if (allWorkers.length < this.maxWorkers) {
      const worker = new Worker(join(process.cwd(), workerPath), {
        workerData: null,
      });

      worker.once('exit', () => {
        // Remove from pool on exit
        const workers = this.workers.get(workerPath) || [];
        const index = workers.indexOf(worker);
        if (index > -1) {
          workers.splice(index, 1);
          this.workers.set(workerPath, workers);
        }
      });

      if (!this.workers.has(workerPath)) {
        this.workers.set(workerPath, []);
      }
      this.workers.get(workerPath)!.push(worker);

      return worker;
    }

    // Wait for worker to become available (simple approach)
    // In production, use a proper queue system
    throw new Error(
      'Worker pool exhausted. Consider increasing pool size or using queue.'
    );
  }

  /**
   * Release worker back to pool
   */
  private releaseWorker(workerPath: string, worker: Worker): void {
    const available = this.availableWorkers.get(workerPath) || [];
    available.push(worker);
    this.availableWorkers.set(workerPath, available);
  }

  /**
   * Terminate all workers
   */
  async terminate(): Promise<void> {
    const terminatePromises: Promise<void>[] = [];

    for (const workers of this.workers.values()) {
      for (const worker of workers) {
        terminatePromises.push(
          worker.terminate().then(() => {
            logger.info('Worker terminated');
          })
        );
      }
    }

    await Promise.all(terminatePromises);
    this.workers.clear();
    this.availableWorkers.clear();
  }

  /**
   * Get pool status
   */
  getStatus() {
    const status: Record<string, { total: number; available: number }> = {};

    for (const [path, workers] of this.workers.entries()) {
      const available = this.availableWorkers.get(path)?.length || 0;
      status[path] = {
        total: workers.length,
        available,
      };
    }

    return status;
  }
}

// Singleton worker pool instance
export const workerPool = new WorkerPool();

// Cleanup on process exit
process.on('SIGTERM', async () => {
  logger.info('Terminating worker pool...');
  await workerPool.terminate();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('Terminating worker pool...');
  await workerPool.terminate();
  process.exit(0);
});
