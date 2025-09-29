#!/usr/bin/env node

/**
 * PWA Icon Generator
 * This script generates the required PWA icons for splash screens
 * Run with: node scripts/generate-pwa-icons.js
 */

const fs = require('fs');
const path = require('path');

// Icon sizes for PWA
const iconSizes = [
  { size: 96, name: 'lottery_logo-96.png' },
  { size: 144, name: 'lottery_logo-144.png' },
  { size: 192, name: 'lottery_logo-192.png' },
  { size: 512, name: 'lottery_logo-512.png' },
];

// Create SVG icon template
function createSVGIcon(size) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FF5722;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#FF9800;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Background circle -->
  <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 4}" fill="url(#grad1)" stroke="#fff" stroke-width="2"/>
  
  <!-- Game controller icon -->
  <g transform="translate(${size / 2 - size / 6}, ${size / 2 - size / 6})" fill="white">
    <!-- Controller body -->
    <rect x="0" y="${size / 12}" width="${size / 3}" height="${size / 6}" rx="${size / 24}" fill="white"/>
    
    <!-- Left stick -->
    <circle cx="${size / 12}" cy="${size / 8}" r="${size / 24}" fill="#333"/>
    
    <!-- Right stick -->
    <circle cx="${size / 4}" cy="${size / 8}" r="${size / 24}" fill="#333"/>
    
    <!-- Buttons -->
    <circle cx="${size / 6}" cy="${size / 12}" r="${size / 36}" fill="#333"/>
    <circle cx="${size / 6}" cy="${size / 6}" r="${size / 36}" fill="#333"/>
  </g>
  
  <!-- Sparkle effects -->
  <g fill="white" opacity="0.8">
    <circle cx="${size / 4}" cy="${size / 4}" r="2" opacity="0.6">
      <animate attributeName="opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite"/>
    </circle>
    <circle cx="${(size * 3) / 4}" cy="${size / 3}" r="1.5" opacity="0.4">
      <animate attributeName="opacity" values="0.4;0.8;0.4" dur="2.5s" repeatCount="indefinite"/>
    </circle>
    <circle cx="${size / 3}" cy="${(size * 3) / 4}" r="1" opacity="0.5">
      <animate attributeName="opacity" values="0.5;0.9;0.5" dur="1.8s" repeatCount="indefinite"/>
    </circle>
  </g>
</svg>`;
}

// Create directories and generate icons
function generateIcons() {
  const locales = ['en', 'fr'];

  locales.forEach(locale => {
    const iconDir = path.join(__dirname, '..', 'public', locale, 'icons');

    // Create directory if it doesn't exist
    if (!fs.existsSync(iconDir)) {
      fs.mkdirSync(iconDir, { recursive: true });
    }

    // Generate SVG icons
    iconSizes.forEach(({ size, name }) => {
      const svgContent = createSVGIcon(size);
      const svgPath = path.join(iconDir, name.replace('.png', '.svg'));
      fs.writeFileSync(svgPath, svgContent);
      console.log(
        `✅ Generated ${locale}/icons/${name.replace('.png', '.svg')}`
      );
    });
  });

  console.log('\n🎉 PWA icons generated successfully!');
  console.log(
    '\nNote: SVG icons are generated. For production, convert to PNG using:'
  );
  console.log('   - Online tools like convertio.co');
  console.log('   - ImageMagick: convert icon.svg -resize 96x96 icon.png');
  console.log('   - Or use the existing PNG icons in the project');
}

// Run the generator
generateIcons();
