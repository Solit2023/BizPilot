const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const inputSvg = path.join(__dirname, '..', 'public', 'icons', 'icon.svg');
const outputDir = path.join(__dirname, '..', 'public', 'icons');

async function generateIcons() {
  console.log('Generating PWA icons...');
  
  for (const size of sizes) {
    const outputPath = path.join(outputDir, `icon-${size}x${size}.png`);
    try {
      await sharp(inputSvg)
        .resize(size, size)
        .png()
        .toFile(outputPath);
      console.log(`✓ Generated ${size}x${size}`);
    } catch (err) {
      console.error(`✗ Failed ${size}x${size}:`, err.message);
    }
  }
  
  // Also generate shortcut icons
  const shortcutSizes = [192];
  const shortcutNames = ['sale', 'inventory', 'dashboard'];
  
  for (const name of shortcutNames) {
    for (const size of shortcutSizes) {
      const outputPath = path.join(outputDir, `${name}-${size}.png`);
      try {
        await sharp(inputSvg)
          .resize(size, size)
          .png()
          .toFile(outputPath);
        console.log(`✓ Generated ${name}-${size}x${size}`);
      } catch (err) {
        console.error(`✗ Failed ${name}-${size}x${size}:`, err.message);
      }
    }
  }
  
  console.log('Done!');
}

generateIcons();