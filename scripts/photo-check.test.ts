import { plausiblePhoto } from './photo-check.mjs';

const commons = (file: string) => `https://upload.wikimedia.org/wikipedia/commons/a/ab/${encodeURIComponent(file)}?utm_source=x`;

describe('plausiblePhoto', () => {
  it.each([
    ['Izchak Visoker', 'Itzhak_Vissoker_1970.jpg'],
    ['Hendyk Kasperczak', 'Kasperczak_Henryk.jpg'],
    ['Brian Turner & Wynton Rufer', 'Wynton_rufer_headshot.JPG'],
    ['Egor Titov/Marat Izmailov', 'M_Izmailov.jpeg'],
    ['Piazza', 'Wilson_Piazza_(cropped).jpg'],
    ['Hamidreza Estili / Mehrdad Minvanchal', 'Hamid_Estili_press_conference.jpg'],
  ])('accepte %s → %s', (name, file) => expect(plausiblePhoto(name, commons(file))).toBe(true));

  it.each([
    ['Ray Richards', 'Vivian_richards_crop.jpg'],
    ['Leighton James', 'Jim_Leighton_2009.jpg'],
    ['Gabriel Popescu', 'Gică_Popescu.jpg'],
    ['Paul McStay', 'McStay,_Willie.jpg'],
    ['Leandro', 'Leandro_Ávila.JPG'],
    ['Jorge Costa', 'Rui_apep_2009.jpg'],
    ['Ricardo Gallego', 'Gallego_(1973).jpg'],
  ])('refuse %s → %s', (name, file) => expect(plausiblePhoto(name, commons(file))).toBe(false));
});
