const lessons = [
  [0, 1, 2, 3],
  [2, 1, 0],
  [0, 2, 4],
  [4, 3, 2, 1],
  [0, 2, 4, 2, 0],
  [4, 3, 2, 1, 0]
];
const noteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const frequencies = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88];
const keyboard = document.querySelector('#keyboard');
const prompt = document.querySelector('#prompt');
const feedback = document.querySelector('#feedback');
const progress = document.querySelector('#progress');
const checkButton = document.querySelector('#check-button');
const nextButton = document.querySelector('#next-button');
const listenButton = document.querySelector('#listen-button');
const clearButton = document.querySelector('#clear-button');
let lessonIndex = 0;
let played = [];
let checked = false;
let audioContext;

// Draw an unlabelled octave. The note names are shown only in the challenge.
noteNames.forEach((name, index) => {
  const key = document.createElement('button');
  key.type = 'button';
  key.className = 'white-key';
  key.setAttribute('aria-label', `Taste ${index + 1}`);
  key.dataset.note = String(index);
  key.addEventListener('click', () => playKey(index, key));
  keyboard.append(key);
});

// Black keys are decorative; they are not part of the introductory lessons.
[0, 1, 3, 4, 5].forEach((whiteIndex) => {
  const key = document.createElement('span');
  key.className = 'black-key';
  key.setAttribute('aria-hidden', 'true');
  key.style.left = `calc(${((whiteIndex + 1) / 7) * 100}% - 0.6rem)`;
  keyboard.append(key);
});

function currentLesson() { return lessons[lessonIndex]; }
function drawLesson() {
  const lesson = currentLesson();
  prompt.innerHTML = `Drücke: <span>${lesson.map((n) => noteNames[n]).join(' · ')}</span>`;
  document.querySelector('#level-label').textContent = `${lessonIndex + 1} / ${lessons.length}`;
  checked = false;
  played = [];
  keyboard.querySelectorAll('.white-key').forEach((key) => key.classList.remove('correct-key', 'wrong-key'));
  feedback.className = 'feedback';
  feedback.textContent = 'Tippe die Tasten in der richtigen Reihenfolge an.';
  checkButton.hidden = false;
  nextButton.hidden = true;
  updateProgress();
}
function updateProgress() { progress.textContent = `${played.length} / ${currentLesson().length} Tasten`; }
function getAudioContext() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}
function tone(note, duration = 0.42) {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequencies[note];
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration + 0.02);
}
function playKey(note, element) {
  if (checked) return;
  tone(note);
  element.classList.add('pressed');
  window.setTimeout(() => element.classList.remove('pressed'), 180);
  played.push(note);
  updateProgress();
}
function playSequence() {
  getAudioContext();
  currentLesson().forEach((note, i) => window.setTimeout(() => tone(note, 0.36), i * 520));
}
listenButton.addEventListener('click', playSequence);
clearButton.addEventListener('click', drawLesson);
checkButton.addEventListener('click', () => {
  if (!played.length) {
    feedback.className = 'feedback feedback-warn';
    feedback.textContent = 'Spiel zuerst die Folge auf dem Keyboard.';
    return;
  }
  checked = true;
  const expected = currentLesson();
  const correct = played.length === expected.length && played.every((note, i) => note === expected[i]);
  keyboard.querySelectorAll('.white-key').forEach((key) => {
    const note = Number(key.dataset.note);
    if (expected.includes(note)) key.classList.add(correct ? 'correct-key' : 'wrong-key');
  });
  feedback.className = correct ? 'feedback feedback-correct' : 'feedback feedback-wrong';
  feedback.textContent = correct ? '✓ Richtig gespielt! Super gemacht!' : '✕ Noch nicht ganz – hör noch einmal hin und versuch es erneut.';
  checkButton.hidden = true;
  nextButton.hidden = false;
  nextButton.textContent = lessonIndex === lessons.length - 1 ? 'Nochmal spielen ↻' : 'Weiter →';
});
nextButton.addEventListener('click', () => {
  lessonIndex = (lessonIndex + 1) % lessons.length;
  drawLesson();
});

const dialog = document.querySelector('#share-dialog');
const shareButton = document.querySelector('#share-button');
const shareUrl = document.querySelector('#share-url');
const qrImage = document.querySelector('#qr-image');
shareButton.addEventListener('click', async () => {
  const url = window.location.href.split('#')[0];
  shareUrl.value = url;
  qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}`;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  if (navigator.share) {
    try {
      await navigator.share({ title: 'TonTasten – Keyboard-Lernspiel', text: 'Spiel mit mir dieses Keyboard-Lernspiel!', url });
    } catch (error) {
      // Closing the native share sheet is not an error; the QR and copy link remain available.
    }
  }
});
document.querySelector('#copy-button').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareUrl.value);
    document.querySelector('#copy-button').textContent = 'Kopiert!';
    window.setTimeout(() => { document.querySelector('#copy-button').textContent = 'Kopieren'; }, 1600);
  } catch (error) {
    shareUrl.select();
    document.execCommand('copy');
    document.querySelector('#copy-button').textContent = 'Kopiert!';
  }
});
drawLesson();
