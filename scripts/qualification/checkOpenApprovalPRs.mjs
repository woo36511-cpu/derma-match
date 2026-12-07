import {readFileSync} from 'node:fs';
import {approvalRegistryBlockers} from './approvalQueue.mjs';
const prs=JSON.parse(readFileSync(process.argv[2],'utf8'));
console.log(approvalRegistryBlockers(prs).join(','));
