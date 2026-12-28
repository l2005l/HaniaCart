import test from 'node:test';
import assert from 'node:assert/strict';
import { freqToNote, midiToFreq, parseNote, noteLabel, detectPitch, nearestString, beatAccent, trainerBpm } from '../public/tone/dsp.js';

const sine = (f, sr = 44100, n = 4096, amp = 0.4, harm = false) => Float32Array.from({ length: n }, (_, i) => amp * (Math.sin(2 * Math.PI * f * i / sr) + (harm ? 0.5 * Math.sin(4 * Math.PI * f * i / sr) + 0.3 * Math.sin(6 * Math.PI * f * i / sr) : 0)));

test('notes and frequencies', () => {
  assert.equal(parseNote('A4'), 69); assert.equal(parseNote('E2'), 40); assert.equal(noteLabel(60), 'C4');
  assert.ok(Math.abs(midiToFreq(69) - 440) < 1e-9); assert.ok(Math.abs(midiToFreq(69, 442) - 442) < 1e-9);
  const n = freqToNote(440); assert.equal(n.name, 'A'); assert.equal(n.octave, 4); assert.equal(n.cents, 0);
  assert.equal(freqToNote(446).cents, 23); assert.equal(freqToNote(82.41).name, 'E');
});

test('pitch detection finds the note, with overtones too', () => {
  for (const f of [82.41, 110, 196, 329.63, 440, 880]) {
    const got = detectPitch(sine(f, 44100, 4096, 0.4, true), 44100);
    assert.ok(got && Math.abs(1200 * Math.log2(got / f)) < 5, f + ' -> ' + got);
  }
  assert.equal(detectPitch(new Float32Array(4096), 44100), null);
  assert.equal(detectPitch(sine(440, 44100, 4096, 0.001), 44100), null);
  const sharp = detectPitch(sine(442, 48000, 4096), 48000); assert.ok(Math.abs(sharp - 442) < 0.6);
});

test('nearest string, metronome accents and speed trainer', () => {
  const s = nearestString(112, 'guitar'); assert.equal(noteLabel(s.midi), 'A2'); assert.ok(s.cents > 0 && s.cents < 40);
  assert.equal(noteLabel(nearestString(329, 'guitar').midi), 'E4');
  assert.equal(beatAccent('4/4', 0, 1, 0), 2); assert.equal(beatAccent('4/4', 2, 1, 0), 1); assert.equal(beatAccent('6/8', 3, 1, 0), 1.4); assert.equal(beatAccent('4/4', 1, 2, 1), 0.35);
  assert.equal(trainerBpm(80, 4, 2, 100, 0), 80); assert.equal(trainerBpm(80, 4, 2, 100, 5), 88); assert.equal(trainerBpm(80, 4, 2, 100, 99), 100);
});
