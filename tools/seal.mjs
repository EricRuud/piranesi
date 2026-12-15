// Run after tools/leaves.py with exactly the same local edition. No PDF or
// reusable key is written to the source tree. Web Crypto expects the tag last.
import {createCipheriv,createHash,randomBytes} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {homedir} from 'node:os'
import {join} from 'node:path'
const pdf=await readFile(process.argv[2]||join(homedir(),'Downloads','Piranesi.pdf'))
const iv=randomBytes(12)
const cipher=createCipheriv('aes-256-gcm',createHash('sha256').update(pdf).digest(),iv)
const bytes=cipher.update(await readFile('assets/leaves.gz'))
await writeFile('assets/folios.bin',Buffer.concat([iv,bytes,cipher.final(),cipher.getAuthTag()]))
