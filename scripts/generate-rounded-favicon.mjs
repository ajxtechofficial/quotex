import fs from 'fs';
import path from 'path';

const logoPath = path.resolve('public/logo.jpg');
const base64 = fs.readFileSync(logoPath).toString('base64');

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <clipPath id="roundedCorners">
      <rect x="0" y="0" width="512" height="512" rx="120" ry="120" />
    </clipPath>
  </defs>
  <image href="data:image/jpeg;base64,${base64}" width="512" height="512" clip-path="url(#roundedCorners)" preserveAspectRatio="xMidYMid slice" />
</svg>`;

fs.writeFileSync(path.resolve('public/favicon.svg'), svgContent);
fs.writeFileSync(path.resolve('public/favicon-rounded.svg'), svgContent);
console.log('SVG Favicons with rounded corners generated successfully!');
