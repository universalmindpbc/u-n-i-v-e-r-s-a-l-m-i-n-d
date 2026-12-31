import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = path => fs.readFileSync(new URL('../'+path, import.meta.url),'utf8');
const page = read('ben-korbel/index.html');
const bio = 'https://universalmind.tv/ben-korbel/';
const graph = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
const person = graph.find(item=>item['@type']==='Person');
assert.equal(person.name,'Ben Korbel');
assert.equal(person.url,bio);
assert.equal(graph.find(item=>item['@type']==='ProfilePage').mainEntity['@id'],person['@id']);
assert.equal(graph.filter(item=>item['@type']==='Organization').length,2);
assert(!/linkedin|\bphd\b|\bunsw\b/i.test(page));
assert(page.includes('<link rel="canonical" href="'+bio+'">'));
for (const match of page.matchAll(/href="#([^"]+)"/g)) assert(page.includes('id="'+match[1]+'"'));
for (const path of ['iam/our-team','iam/about','iam/traction','Informatics/read','read']) {
  assert(read(path+'/index.html').includes('href="/ben-korbel/"'),path);
}
for (const asset of ['llms.txt','read/resources.json','sitemaps/portals.xml']) assert(read(asset).includes(bio),asset);
const mapped=['iam','portals','other-public-pages'].map(map=>read('sitemaps/'+map+'.xml')).join('');
assert(!/\/study<|\/shop\/|\/events\/|\/iam\/research\/computer-vision\//.test(mapped));
assert(!read('iam/privacy-first/index.html').includes('noindex'));
assert(read('iam/research/computer-vision/index.html').includes('noindex'));
assert(read('robots-staging.txt').includes('Disallow: /*'));
console.log('Profile, linked identity, public metadata, protected exclusions and incoming links passed.');
