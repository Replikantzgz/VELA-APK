import { K_STRUCTURE } from './structure';
import { K_SMC } from './smc';
import { K_PATTERNS } from './patterns';
import { K_FIB } from './fibonacci';
import { K_INDICATORS } from './indicators';
import { K_RISK } from './risk';
import { K_HISTORY } from './history';
import { K_PLAYBOOK } from './playbook';
import { K_EXAMPLES } from './examples';
export { KNOWLEDGE_LITE } from './lite';

// Conocimiento completo (modo experto). Pesa unos ~20-25k tokens por consulta.
export const KNOWLEDGE_DEEP = [K_STRUCTURE, K_SMC, K_PATTERNS, K_FIB, K_INDICATORS, K_RISK, K_HISTORY, K_PLAYBOOK, K_EXAMPLES].join('\n');
