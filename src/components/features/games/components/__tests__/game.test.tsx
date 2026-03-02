import { GamesPage } from '../game';

describe('Game Export', () => {
  it('should export GamesPage component', () => {
    expect(GamesPage).toBeDefined();
    expect(typeof GamesPage).toBe('function');
  });
});
