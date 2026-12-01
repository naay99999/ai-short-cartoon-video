#!/bin/sh
# toon.js = the Pen/head/face library (kit/vendor/toon.ts, types stripped) + the Roman-era cast (kit/engine/roman.js)
cd "$(dirname "$0")"
node -e "const m=require('node:module'),fs=require('fs'),src=fs.readFileSync('../../../vendor/toon.ts','utf8');let o;for(const mode of ['strip','transform']){try{o=m.stripTypeScriptTypes(src,{mode});break}catch(e){}}fs.writeFileSync('toonbase.js',o)"
cat toonbase.js roman.js > toon.js && rm toonbase.js
