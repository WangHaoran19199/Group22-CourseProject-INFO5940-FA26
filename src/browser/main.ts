import { HttpPetApi, MockPetApi } from './client/pet-api';
import { PetService } from './pet/pet-service';
import { MockCommentary } from './session/commentary-mock';
import { Session } from './session/session';
import { mount } from './ui/app-view';
import { RaceCanvas } from './ui/race-canvas';
import { RaceView } from './ui/race-view';

const useMock = import.meta.env.VITE_PET_API === 'mock';
function start() {
  history.replaceState(null,'','#start');
  const canvas = new RaceCanvas();
  const session = new Session({
    pet: new PetService(useMock ? new MockPetApi() : new HttpPetApi(), crypto.randomUUID()),
    commentary: new MockCommentary(),
    now: () => performance.now(),
    newId: () => crypto.randomUUID(),
    newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0]!,
    loadArt: (roster,signal) => canvas.load(roster,signal),
  });
  mount(document.getElementById('app')!,session,new RaceView(session,canvas),useMock,start);
}
window.addEventListener('pageshow', event => { if (event.persisted) start(); });
start();
