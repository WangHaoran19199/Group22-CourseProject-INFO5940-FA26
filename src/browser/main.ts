import { HttpPetApi, MockPetApi } from './client/pet-api';
import { PetService } from './pet/pet-service';
import type { Scenario } from './session/commentary-mock';
import { Controller } from './commentary/controller';
import { Speaker, browserPlayback, simulatedPlayback } from './commentary/speech';
import { offline, httpCommentary } from './client/commentary-api';
import { Session } from './session/session';
import { mount } from './ui/app-view';
import { RaceCanvas } from './ui/race-canvas';
import { RaceView } from './ui/race-view';

const useMock = import.meta.env.VITE_PET_API === 'mock';
function start() {
  history.replaceState(null,'','#start');
  const canvas = new RaceCanvas();
  const scenario:Scenario={};
  const speaker=useMock ? new Speaker(simulatedPlayback,()=>!!scenario.noVoice)
    : new Speaker(browserPlayback,()=>!window.speechSynthesis || !window.SpeechSynthesisUtterance);
  const session = new Session({
    pet: new PetService(useMock ? new MockPetApi() : new HttpPetApi(), crypto.randomUUID()),
    commentary: new Controller(useMock ? offline(scenario) : httpCommentary,speaker,scenario),
    now: () => performance.now(),
    newId: () => crypto.randomUUID(),
    newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0]!,
    loadArt: (roster,signal) => canvas.load(roster,signal),
  });
  mount(document.getElementById('app')!,session,new RaceView(session,canvas),useMock,start);
}
window.addEventListener('pageshow', event => { if (event.persisted) start(); });
start();
