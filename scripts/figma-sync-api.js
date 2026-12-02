#!/usr/bin/env node

/**
 * FIGMA API SYNC SCRIPT
 * 
 * Synchronize variables from Figma Design System to TypeScript
 * 
 * Usage:
 *   FIGMA_TOKEN=your_token node scripts/figma-sync-api.js
 * 
 * Get token: https://www.figma.com/developers/api#authentication
 * File ID: zzqnlORKgXOrWByUNIVvKT (TailwindCSS Design System)
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const FIGMA_FILE_ID = 'zzqnlORKgXOrWByUNIVvKT';
const FIGMA_API = 'https://api.figma.com/v1';
const TOKEN = process.env.FIGMA_TOKEN;

if (!TOKEN) {
  console.log(`
❌ FIGMA_TOKEN not set!

Setup:
1. Go to https://www.figma.com/developers/api#authentication
2. Create a Personal Access Token
3. Run: FIGMA_TOKEN=your_token npm run sync-figma-api

Or create .env.local:
FIGMA_TOKEN=your_token
`);
  process.exit(1);
}

function fetchFigma(path) {
  return new Promise((resolve, reject) => {
    const url = `${FIGMA_API}${path}`;
    
    const options = {
      headers: {
        'X-Figma-Token': TOKEN,
      },
    };
    
    https.get(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Failed to parse response: ${e.message}`));
        }
      });
    }).on('error', reject);
  });
}

async function syncFigmaVariables() {
  console.log('🔄 Syncing Figma variables...\n');
  
  try {
    // Fetch file variables
    console.log(`📥 Fetching from Figma file: ${FIGMA_FILE_ID}`);
    const data = await fetchFigma(`/files/${FIGMA_FILE_ID}/variables/local`);
    
    if (!data.variables) {
      console.log('⚠️  No variables found in Figma file');
      console.log('Make sure you have variables defined in: Assets → Variables');
      process.exit(1);
    }
    
    // Parse variables by collection
    const collections = {};
    
    for (const [id, variable] of Object.entries(data.variables)) {
      const collection = variable.variableCollectionId;
      if (!collections[collection]) {
        collections[collection] = [];
      }
      
      collections[collection].push({
        name: variable.name,
        value: variable.valuesByMode[Object.keys(variable.valuesByMode)[0]],
        id: variable.id,
      });
    }
    
    // Generate TypeScript file
    let ts = `/**
 * FIGMA VARIABLES - AUTO-GENERATED
 * 
 * Synced from: https://www.figma.com/design/${FIGMA_FILE_ID}
 * Time: ${new Date().toISOString()}
 * 
 * ⚠️  Do not edit manually - regenerate with: FIGMA_TOKEN=xxx npm run sync-figma-api
 */

export const figmaVariables = {
`;

    for (const [collectionId, vars] of Object.entries(collections)) {
      // Try to group by type
      const grouped = {};
      for (const v of vars) {
        const type = v.name.split('/')[0] || 'other';
        if (!grouped[type]) grouped[type] = [];
        grouped[type].push(v);
      }
      
      for (const [type, typeVars] of Object.entries(grouped)) {
        ts += `  ${type}: {\n`;
        for (const v of typeVars) {
          const key = v.name.split('/').pop();
          ts += `    ${key}: ${typeof v.value === 'string' ? `"${v.value}"` : v.value},\n`;
        }
        ts += `  },\n`;
      }
    }
    
    ts += `} as const;\n`;
    
    // Write TypeScript file
    const tsPath = path.join(__dirname, '../src/lib/design-tokens.figma.ts');
    fs.writeFileSync(tsPath, ts, 'utf8');
    console.log(`\n✅ Generated: ${tsPath}`);
    
    // Update metadata
    const metaPath = path.join(__dirname, '../docs/FIGMA_SYNC_META.json');
    fs.writeFileSync(metaPath, JSON.stringify({
      synced: new Date().toISOString(),
      fileId: FIGMA_FILE_ID,
      variablesCount: Object.keys(data.variables).length,
      collections: Object.keys(collections).length,
    }, null, 2), 'utf8');
    
    console.log(`✅ Metadata: ${metaPath}`);
    console.log(`\n🎉 Figma sync complete!`);
    
  } catch (error) {
    console.error('❌ Sync failed:', error.message);
    process.exit(1);
  }
}

syncFigmaVariables();
