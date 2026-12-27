'use strict';

/* Chord formulas adapted from @tonaljs/chord-type 5.5.1 (data.ts).
The MIT License (MIT)

Copyright (c) 2015 danigb

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// Degree formulas preserve how the bass and chord tones should be spelled.
const pianoChordTypes=[
 ['','1 3 5'],
 ['maj7','1 3 5 7'],
 ['maj9','1 3 5 7 9','大九和弦'],
 ['maj11','1 3 5 7 9 11','大十一和弦'],
 ['maj13','1 3 5 7 9 13','大十三和弦'],
 ['6','1 3 5 6','大六和弦'],
 ['6/9','1 3 5 6 9','六九和弦'],
 ['maj7♭6','1 3 b6 7'],
 ['maj7♯11','1 3 5 7 #11'],
 ['maj7♯9','1 3 5 7 #9'],
 ['m','1 b3 5'],
 ['m7','1 b3 5 b7'],
 ['mMaj7','1 b3 5 7'],
 ['m6','1 b3 5 6','小六和弦'],
 ['m9','1 b3 5 b7 9','小九和弦'],
 ['mMaj9','1 b3 5 7 9','小大九和弦'],
 ['m11','1 b3 5 b7 9 11','小十一和弦'],
 ['m13','1 b3 5 b7 9 13','小十三和弦'],
 ['mMaj11','1 b3 5 7 9 11'],
 ['mMaj13','1 b3 5 7 9 13'],
 ['m♭6','1 b3 5 b6'],
 ['m7♭6','1 b3 5 b6 b7'],
 ['m9♭6','1 b3 5 b6 b7 9'],
 ['dim','1 b3 b5'],
 ['dim7','1 b3 b5 bb7'],
 ['m7♭5','1 b3 b5 b7'],
 ['7','1 3 5 b7'],
 ['9','1 3 5 b7 9','属九和弦'],
 ['13','1 3 5 b7 9 13','属十三和弦'],
 ['7♯11','1 3 5 b7 #11'],
 ['7♭9','1 3 5 b7 b9','属七降九'],
 ['7♯9','1 3 5 b7 #9','属七升九'],
 ['alt7','1 3 b7 b9'],
 ['sus4','1 4 5','挂四和弦'],
 ['sus2','1 2 5','挂二和弦'],
 ['7sus4','1 4 5 b7','属七挂四'],
 ['11','1 5 b7 9 11','十一和弦'],
 ['7♭9sus4','1 4 5 b7 b9'],
 ['aug','1 3 #5'],
 ['m♯5','1 b3 #5'],
 ['maj7♯5','1 3 #5 7','大七升五'],
 ['maj9♯11','1 3 5 7 9 #11'],
 ['sus24','1 2 4 5'],
 ['maj9♯5','1 3 #5 7 9'],
 ['7♯5','1 3 #5 b7'],
 ['7♯5♯9','1 3 #5 b7 #9'],
 ['9♯5','1 3 #5 b7 9'],
 ['9♯5♯11','1 3 #5 b7 9 #11'],
 ['7♯5♭9','1 3 #5 b7 b9'],
 ['7♯5♭9♯11','1 3 #5 b7 b9 #11'],
 ['augadd♯9','1 3 #5 #9'],
 ['augadd9','1 3 #5 9'],
 ['6♯11','1 3 5 6 #11'],
 ['maj7add13','1 3 5 6 7 9'],
 ['6/9♯11','1 3 5 6 9 #11'],
 ['m6/9','1 b3 5 6 9'],
 ['7♭6','1 3 5 b6 b7'],
 ['maj7♯9♯11','1 3 5 7 #9 #11'],
 ['maj13♯11','1 3 5 7 9 #11 13'],
 ['maj7♭9','1 3 5 7 b9'],
 ['7♯11♭13','1 3 5 b7 #11 b13'],
 ['7add13','1 3 5 b7 13'],
 ['7♯9♯11','1 3 5 b7 #9 #11'],
 ['13♯9♯11','1 3 5 b7 #9 #11 13'],
 ['7♯9♯11♭13','1 3 5 b7 #9 #11 b13'],
 ['13♯9','1 3 5 b7 #9 13'],
 ['7♯9♭13','1 3 5 b7 #9 b13'],
 ['9♯11','1 3 5 b7 9 #11'],
 ['13♯11','1 3 5 b7 9 #11 13'],
 ['9♯11♭13','1 3 5 b7 9 #11 b13'],
 ['7♭9♯11','1 3 5 b7 b9 #11'],
 ['13♭9♯11','1 3 5 b7 b9 #11 13'],
 ['7♭9♭13♯11','1 3 5 b7 b9 #11 b13'],
 ['13♭9','1 3 5 b7 b9 13'],
 ['7♭9♭13','1 3 5 b7 b9 b13'],
 ['7♭9♯9','1 3 5 b7 b9 #9'],
 ['add9','1 3 5 9','加九和弦'],
 ['add4','1 3 4 5','加四和弦'],
 ['7susadd3','1 3 4 5 b7'],
 ['add♭9','1 3 5 b9'],
 ['(♭5)','1 3 b5'],
 ['13♭5','1 3 b5 6 b7 9'],
 ['maj7♭5','1 3 b5 7'],
 ['maj9♭5','1 3 b5 7 9'],
 ['7♭5','1 3 b5 b7'],
 ['9♭5','1 3 b5 b7 9'],
 ['7(no5)','1 3 b7','属七省五音'],
 ['7♭13','1 3 b7 b13'],
 ['9(no5)','1 3 b7 9'],
 ['13(no5)','1 3 b7 9 13'],
 ['9♭13','1 3 b7 9 b13'],
 ['madd4','1 b3 4 5'],
 ['mMaj7♭6','1 b3 5 b6 7'],
 ['mMaj9♭6','1 b3 5 b6 7 9'],
 ['m7add11','1 b3 5 b7 11'],
 ['madd9','1 b3 5 9','小三加九'],
 ['o7M7','1 b3 b5 6 7'],
 ['oM7','1 b3 b5 7'],
 ['m♭6M7','1 b3 b6 7'],
 ['m7♯5','1 b3 b6 b7'],
 ['m9♯5','1 b3 b6 b7 9'],
 ['m11A','1 b3 #5 b7 9 11'],
 ['m♭6♭9','1 b3 b6 b9'],
 ['m9♭5','1 b3 b5 b7 9'],
 ['maj7♯5sus4','1 4 #5 7'],
 ['maj9♯5sus4','1 4 #5 7 9'],
 ['7♯5sus4','1 4 #5 b7'],
 ['maj7sus4','1 4 5 7'],
 ['maj9sus4','1 4 5 7 9'],
 ['9sus4','1 4 5 b7 9'],
 ['13sus4','1 4 5 b7 9 13'],
 ['7sus4♭9♭13','1 4 5 b7 b9 b13'],
 ['quartal','1 4 b7 b10'],
 ['11♭9','1 5 b7 b9 11'],
 // Three-finger seventh chords with just root, third and seventh.
 ['maj7(no5)','1 3 7','大七省五音'],
 ['m7(no5)','1 b3 b7','小七省五音'],
 ['mMaj7(no5)','1 b3 7','小大七省五音'],
];

// Match by pitch class, retaining the actual bass and octave doublings for display.
const chordPatterns=new Map();
const commonChords=new Set([...suffix,'sus2','sus4','7sus4','6','m6','6/9','add9','madd9','9','maj9','m9','11','m11','13']);
for(const [symbol,formula,description] of pianoChordTypes){
 const degrees=new Map();
 let mask=0;
 for(const tone of formula.split(' ')){
  const degree=(Number(tone.replace(/^[b#]+/,''))-1)%7;
  const offset=tone.startsWith('bb')?-2:tone.startsWith('b')?-1:tone.startsWith('#')?1:0;
  const step=diatonic[degree]+offset;
  degrees.set(step,degree);
  mask|=1<<step;
 }
 const quality=qualities[suffix.indexOf(symbol)]||description||'';
 // Prefer common inversions (C/E) over rare respellings (Em♯5).
 const rank=commonChords.has(symbol)?0:symbol.includes('no5')?2:1;
 if(!chordPatterns.has(mask)||rank<chordPatterns.get(mask).rank)
  chordPatterns.set(mask,{symbol,quality,degrees,rank});
}
function identifyChord(pitches){
 const pcs=[...new Set(pitches.map(n=>n%12))].sort((a,b)=>a-b);
 if(pcs.length<3)return null;
 const bass=Math.min(...pitches)%12;
 let best=null;
 for(const root of pcs){
  const mask=pcs.reduce((m,pc)=>m|1<<((pc-root+12)%12),0);
  const type=chordPatterns.get(mask);
  if(!type)continue;
  const score=type.rank*2+(root===bass?0:1);
  if(!best||score<best.score)best={root,type,score};
 }
 if(!best)return null;
 const {root,type}=best,letters='CDEFGAB';
 function spell(midi,octave){
  const degree=type.degrees.get((midi-root+12)%12);
  const index=(letters.indexOf(names[root][0])+degree)%7;
  const delta=(midi-diatonic[index]+18)%12-6;
  const accidental=(delta<0?'♭':'♯').repeat(Math.abs(delta));
  return letters[index]+accidental+(octave?Math.floor((midi-delta)/12)-1:'');
 }
 const symbol=names[root]+type.symbol+(bass===root?'':'/'+spell(bass,false));
 return {symbol,quality:type.quality,notes:pitches.map(n=>spell(n,true))};
}
