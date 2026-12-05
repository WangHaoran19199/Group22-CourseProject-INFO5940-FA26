// Browser entry point. Until the Session, Engine and Commentary areas land,
// this mounts the pet-creation steps on their own. The ConfirmedPet handoff
// is logged to the console for teammates integrating it.
//
// VITE_PET_API=mock uses fixed synthetic responses (no server, no OpenAI).

import type { ConfirmedPet } from '../shared/pet';
import { HttpPetApi, MockPetApi } from './client/pet-api';
import { PetService } from './pet/pet-service';
import { h } from './ui/dom';
import { PetCreationView } from './ui/pet-creation-view';

const useMock = import.meta.env.VITE_PET_API === 'mock';
const api = useMock ? new MockPetApi() : new HttpPetApi();
const service = new PetService(api, crypto.randomUUID());

const view = new PetCreationView({
  service,
  onConfirmed: (pet: ConfirmedPet) => {
    console.info('ConfirmedPet', { ...pet, sprite: { ...pet.sprite, imageDataUrl: `${pet.sprite.imageDataUrl.slice(0, 40)}…` } });
  },
});

document.getElementById('app')!.append(
  h(
    'header',
    { class: 'topbar' },
    h('span', { class: 'logo', text: 'Draw & Dash' }),
    useMock ? h('span', { class: 'badge badge-sun', text: 'Mock AI' }) : null,
  ),
  view.root,
);
