// ABOUTME: Checks the static portfolio page for required content, links and assets.
// ABOUTME: Run with `node --test tests/*.test.mjs` from the repository root.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('page is titled with name and headline', () => {
  assert.match(html, /<title>Sinan Rassam · Technical Lead<\/title>/);
  assert.match(html, /<h1[^>]*>Sinan Rassam<\/h1>/);
  assert.match(html, /<p class="eyebrow">Technical Lead · Auckland, NZ<\/p>/);
  assert.match(html, /<meta name="description" content="Sinan Rassam is a Technical Lead /);
});

test('page declares language, charset, viewport and description', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta charset="utf-8">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(html, /<meta name="description" content="[^"]+">/);
});

test('page links to LinkedIn and GitHub profiles', () => {
  assert.match(html, /href="https:\/\/www\.linkedin\.com\/in\/sinanrassam\/"/);
  assert.match(html, /href="https:\/\/github\.com\/sinanrassam"/);
});

test('external links open in a new tab without exposing the opener', () => {
  const links = [...html.matchAll(/<a\b[^>]*href="https?:\/\/[^"]*"[^>]*>/g)].map((m) => m[0]);
  assert.ok(links.length > 0, 'expected at least one external link');
  for (const link of links) {
    assert.match(link, /target="_blank"/, `link does not open in a new tab: ${link}`);
    assert.match(link, /rel="noopener noreferrer"/, `link is missing rel: ${link}`);
  }
});

test('page writes the company and product names in house style', () => {
  assert.doesNotMatch(html, /LesMills/, 'company name should be written Les Mills');
  assert.match(html, /LESMILLS\+/);
  assert.match(html, /LESMILLS Instructor/);
  assert.match(html, /LESMILLS Content/);
  assert.match(html, /Les Mills International/);
});

test('page does not claim to have built the video streaming technology', () => {
  assert.doesNotMatch(html, /streaming platform/i);
});

test('Les Mills product work is described in a tense that covers past and current work', () => {
  assert.match(html, /I've built and run the backend services/);
  assert.match(html, /I've worked across LESMILLS\+/);
  assert.doesNotMatch(html, /I build and run/);
});

test('about section introduces the current role and team', () => {
  const about = html.match(/<section[^>]*id="about"[\s\S]*?<\/section>/)?.[0];
  assert.ok(about, 'missing about section');
  assert.match(about, /I'm a Technical Lead/);
  assert.match(about, /I lead the team behind LESMILLS Content and LESMILLS Instructor Content/);
});

test('Les Mills work card covers all three products', () => {
  const card = html.match(/<article class="card">(?:(?!<\/article>)[\s\S])*<h3>Les Mills platforms<\/h3>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card, 'missing Les Mills platforms card');
  for (const product of ['LESMILLS+', 'LESMILLS Instructor', 'LESMILLS Content']) {
    assert.ok(card.includes(product), `card does not mention ${product}`);
  }
});

test('current role tech stack lists AWS first', () => {
  assert.match(html, /<meta name="description" content="[^"]* with AWS, TypeScript, Node\.js and React\.">/);
  assert.match(html, /<p class="card__stack">AWS · TypeScript · Node\.js · React<\/p>/);
});

test('selected work links to each live project', () => {
  const cards = [...html.matchAll(/<article class="card">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  const linkFor = (title) => {
    const card = cards.find((c) => c.includes(`<h3>${title}</h3>`));
    assert.ok(card, `missing card ${title}`);
    return card.match(/<a\b[^>]*href="([^"]+)"/)?.[1];
  };
  assert.equal(linkFor('Les Mills platforms'), 'https://www.lesmills.com/');
  assert.equal(linkFor('Babylon Charitable Trust'), 'https://babylon.org.nz/');
  assert.equal(linkFor('Kiwi Bright'), 'https://brighthousewash.co.nz/');
  assert.equal(linkFor('Homelab'), undefined, 'the homelab is private and has no link');
});

test('skills section shows every skill group from the CV as tags', () => {
  const skills = html.match(/<section[^>]*id="skills"[\s\S]*?<\/section>/)?.[0];
  assert.ok(skills, 'missing skills section');
  const groups = {
    'Languages': ['TypeScript', 'JavaScript', 'Java', 'PHP', 'C#'],
    'Backend': ['Node.js', 'REST APIs', 'GraphQL', 'PostgreSQL'],
    'Frontend': ['React', 'Apollo', 'HTML', 'CSS'],
    'Cloud (AWS)': ['Lambda', 'API Gateway', 'SNS', 'SQS', 'DynamoDB', 'S3', 'CloudFront', 'AppSync'],
    'Quality &amp; Operations': ['Jest', 'Mocha', 'Automated Testing', 'End-to-End Testing', 'Playwright', 'Katalon Studio'],
    'DevOps &amp; Monitoring': ['GitLab CI/CD', 'GitHub CI/CD', 'Datadog', 'CloudWatch', 'PagerDuty', 'Jira Service Management', 'CloudFormation'],
    'Architecture &amp; Methodologies': ['Domain-Driven Design', 'Event-Driven Architecture', 'Microservices', 'Agile Delivery', 'Scrum', 'Kanban'],
  };
  for (const [name, tags] of Object.entries(groups)) {
    const group = skills.match(new RegExp(`<h3>${name.replace(/[()]/g, '\\$&')}</h3>\\s*<ul class="tags">([\\s\\S]*?)</ul>`))?.[1];
    assert.ok(group, `missing skill group ${name}`);
    const found = [...group.matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]);
    assert.deepEqual(found, tags, `wrong tags for ${name}`);
  }
});

test('skill tags are not highlighted', () => {
  assert.doesNotMatch(html, /tag--core/);
});

test('experience and education rows stack title, organisation and dates on narrow screens', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const narrow = css.match(/@media \(max-width: 600px\) \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(narrow, 'missing narrow-screen media query');
  assert.match(narrow, /\.roles li \{[^}]*flex-direction: column;/);
  assert.match(narrow, /\.roles__org \{[^}]*display: block;/);
  assert.match(narrow, /\.roles__org::before \{[^}]*content: none;/);
});

test('every experience and education row marks up its organisation separately', () => {
  const rows = [...html.matchAll(/<ol class="roles">([\s\S]*?)<\/ol>/g)].flatMap((m) => [...m[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((r) => r[1]));
  assert.equal(rows.length, 7);
  for (const row of rows) {
    assert.match(row, /<strong>[^<]+<\/strong>\s*<span class="roles__org">[^<·]+<\/span>/, `row lacks a separate organisation: ${row}`);
  }
});

test('education section lists the degree and the AWS certification', () => {
  const education = html.match(/<section[^>]*id="education"[\s\S]*?<\/section>/)?.[0];
  assert.ok(education, 'missing education section');
  assert.match(education, /05 \/ Education/);
  assert.match(education, /AWS Certified Developer, Associate[\s\S]*?<span class="roles__dates">2022<\/span>/);
  assert.match(education, /Computer Systems Engineering Bachelor Degree[\s\S]*?Auckland University of Technology[\s\S]*?2020/);
  assert.doesNotMatch(education, /<img/, 'education uses text only, no logos');
});

test('page has about, skills, work, experience and education sections', () => {
  for (const id of ['about', 'skills', 'work', 'experience', 'education']) {
    assert.match(html, new RegExp(`<section[^>]*id="${id}"`), `missing section #${id}`);
  }
});

test('experience lists every role from the CV with its organisation and dates', () => {
  const experience = html.match(/<section[^>]*id="experience"[\s\S]*?<\/section>/)?.[0];
  assert.ok(experience, 'missing experience section');
  const rows = [...experience.matchAll(/<strong>([^<]+)<\/strong>\s*<span class="roles__org">([^<]+)<\/span>[\s\S]*?<span class="roles__dates">([^<]+)<\/span>/g)]
    .map(([, title, org, dates]) => [title, org, dates]);
  assert.deepEqual(rows, [
    ['Technical Lead', 'Les Mills International', '2026 to now'],
    ['Senior Software Engineer', 'Les Mills International', '2022 to 2026'],
    ['Software Engineer', 'Les Mills International', '2020 to 2022'],
    ['Junior Software Engineer', 'Les Mills International', '2019 to 2020'],
    ['Software Engineer', 'Nexlogic (freelance)', '2015 to now'],
  ]);
});

test('page offers the full CV on request through LinkedIn', () => {
  const note = html.match(/<p class="cv-note">([\s\S]*?)<\/p>/)?.[1];
  assert.ok(note, 'missing CV note');
  assert.match(note, /Full CV available on request/);
  assert.match(note, /<a\b[^>]*href="https:\/\/www\.linkedin\.com\/in\/sinanrassam\/"/);
});

test('page exposes no phone number or email address', () => {
  const visibleText = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(html, /href="(mailto|tel):/i, 'page links to an email address or phone number');
  assert.doesNotMatch(visibleText, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'page shows an email address');
  assert.doesNotMatch(visibleText, /\d[\d\s-]{6,}\d/, 'page shows a phone-like run of digits');
});

test('every local asset the page references exists', () => {
  const refs = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 0, 'expected at least one local asset');
  for (const ref of refs) {
    assert.ok(existsSync(new URL(`../${ref}`, import.meta.url)), `missing local asset ${ref}`);
  }
});

test('GitHub Pages serves the files without Jekyll processing', () => {
  assert.ok(existsSync(new URL('../.nojekyll', import.meta.url)));
});
