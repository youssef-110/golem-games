// Places are fetched when they are needed.
export const PLACES = {};
const get = { 1: () => import('./place1.js'), 2: () => import('./place2.js'), 3: () => import('./place3.js'), 4: () => import('./place4.js') };
export const fetchPlace = async id => PLACES[id] ||= (await get[id]()).default;
