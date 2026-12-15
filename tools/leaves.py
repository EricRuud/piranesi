"""Index the journal leaves in the supplied 273-page PDF. Run from the repository root."""
import gzip, json, re, subprocess, sys
from pathlib import Path

source = Path(sys.argv[1]).expanduser() if len(sys.argv)>1 else Path.home()/'Downloads/Piranesi.pdf'
sheets = subprocess.check_output(['pdftotext','-layout','-enc','UTF-8',source,'-']).decode().split('\f')[:-1]
assert len(sheets)==273 and 'Ghanaian' in sheets[182], 'This index needs the supplied edition'

plain=subprocess.check_output(['pdftotext','-enc','UTF-8',source,'-']).decode().split('\f')
def leaf(i):
    lines=sheets[i-1].rstrip().splitlines()
    if lines and lines[-1].strip()==str(i-19):lines.pop()
    paras=[]
    start=True
    indent=0
    for row in lines:
        line=' '.join(row.replace('\x08','').split())
        if not line:
            start=True
            continue
        # Keep the hanging indents of lists and the paragraph indents of dialogue.
        column=len(row)-len(row.lstrip())
        if (start or column>indent or re.match(r'^(?:•|No\. \d+) ',line)
            or re.match(r'^((second|third|fourth) )?entry for the ',line)
            or paras[-1].endswith('south-western halls')):
            paras.append(line)
        else:
            paras[-1]+= ('' if paras[-1].endswith(('-', '\xad')) else ' ')+line
        indent=column
        start=False
    # Restore soft line breaks from the reading-order text when both
    # extractions agree. This keeps real compound words hyphenated.
    result='\n\n'.join(paras).replace('\xad','')
    source_text=plain[i-1].replace('\xad','').replace('\n','')
    return re.sub(r'(\w+)-(\w+)',lambda m:m[1]+m[2] if m[1]+m[2] in source_text and m[0] not in source_text else m[0],result)

pages={i:leaf(i) for i in range(22,265) if i not in {38,102,142,190,204,250} and leaf(i)}
assert len(pages)==229 and all(len(t)>20 for t in pages.values()),len(pages)
# Page references are printed page numbers, independent of the page numbers
# written in Matthew's earlier journals.
payload={p-19:t for p,t in pages.items()}
out=Path('assets/leaves.gz')
out.write_bytes(gzip.compress(json.dumps(payload,ensure_ascii=False).encode(),mtime=0))
print(len(pages), 'pages,',sum(len(t.split()) for t in pages.values()),'words')
