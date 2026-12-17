'use strict';

// Build the README timing diagram from the tested scan trace.
const fs = require('node:fs');
const path = require('node:path');
const { compare } = require('./compare');

function plot({ traces, duration }) {
  const [early, correct] = [traces.faulty[0][0], traces.expected[0][0]];
  const x = t => 216 + 660 * t / duration;
  const midpoint = (x(early) + x(correct)) / 2;
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 916 306" width="916" height="306" role="img" aria-labelledby="title desc">',
    '<title id="title">A one-scan Cancel pulse resets the on-delay timer</title>',
    '<desc id="desc">Ready rises at ' + correct + ' ms with the Cancel contact and at ' + early + ' ms without it. All times refer to scan starts.</desc>',
    '<rect width="916" height="306" rx="10" fill="#f8fafc"/>',
    '<g font-family="Arial, sans-serif" fill="#142b41">',
    '<text x="24" y="32" font-size="19" font-weight="bold">TON · 200 ms</text>',
    '<text x="876" y="32" text-anchor="end" font-size="15">Offline simulation  /  50 ms per scan</text>',
    '<rect x="' + x(early) + '" y="145" width="' + (x(correct) - x(early)) + '" height="106" fill="#fee6d7"/>',
  ];
  for (let t = 0; t <= duration; t += 50) {
    svg.push('<path d="M' + x(t) + ' 51 V250" stroke="#cad6e0" stroke-dasharray="3 4"/>',
      '<text x="' + x(t) + '" y="274" font-size="14" text-anchor="middle">' + t + '</text>');
  }
  const lane = (y, name, values, color) => {
    let d = 'M216 ' + y;
    for (const [t, value] of values) d += ' H' + x(t) + ' V' + (y - 25 * value);
    svg.push('<text x="24" y="' + (y - 7) + '" font-size="16">' + name + '</text>',
      '<path d="' + d + ' H' + x(duration) + '" fill="none" stroke="' + color + '" stroke-width="3"/>');
  };
  lane(84, 'Request', traces.request, '#365f8a');
  lane(132, 'Cancel', traces.cancel, '#365f8a');
  lane(181, 'Ready · reference', traces.expected, '#007660');
  lane(239, 'Ready · no Cancel', traces.faulty, '#ae3c0a');
  svg.push('<text x="' + midpoint + '" y="204" fill="#912e08" font-size="15" font-weight="bold" text-anchor="middle">' +
    (correct - early) + ' ms early</text>',
    '<text x="24" y="274" font-size="14">Scan start (ms)</text>', '</g>', '</svg>');
  return svg.join('\n') + '\n';
}

if (require.main === module) fs.writeFileSync(path.join(__dirname, 'trace.svg'), plot(compare('20')));
module.exports = { plot };
