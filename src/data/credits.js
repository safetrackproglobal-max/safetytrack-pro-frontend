// Makers of the videos on public pages and the licences they ask us to show. Pure JS: used by CreditsPage.js and scripts/prerender.mjs.
export const CREDITS_PATH = '/credits';
export const CREDITS_META = {
  title: 'Photo and Video Credits | SafeTrack Pro Global',
  description: 'The people and organisations who made the photos and videos on the SafeTrack Pro Global website, with a link to each original file and its licence.',
  h1: 'Photo and video credits',
  lead: 'The work photos and site videos on this website are real. These are the people and organisations who made them, with a link to each original.'
};
export const VIDEO_CREDITS = [
  { use: 'Site check video on the home page', text: 'We cut three clips together and added the SafeTrack AI boxes. The edited clip is shared under CC BY-SA 4.0.', licence: ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'], from: [
    ['Man welding a metal structure, Bengaluru', 'Subhashish Panigrahi', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Man_welding_a_metal_structure_in_a_newly_constructed_house_in_Bengaluru,_India.webm'],
    ['Building construction crane, Haringey', 'Acabashi', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm'],
    ['Welding a water supply pipe', 'Роман Рябенко', 'CC0', 'https://commons.wikimedia.org/wiki/File:Welding_a_water_supply_pipe.webm']] },
  { use: 'Warehouse video on the home page', text: 'We added the status panel.', licence: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'], from: [
    ['Warehouse loading docks', 'domdomegg', 'CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Amazon_warehouse_BHX4_loading_docks_1.webm']] }
];
export const CREDITS_NOTE = 'All originals are on Wikimedia Commons. We cropped the photos and blurred brand names on some of them. The makers did not check or approve SafeTrack.';
