export const commonSources = [
    { id: 'lpm', name: 'La Página Millonaria' },
    { id: 'tyc', name: 'TyCSports' },
    { id: 'ole', name: 'Olé' },
    { id: 'espn', name: 'ESPN' },
    { id: 'bolavip', name: 'Bolavip' },
    { id: 'clarin', name: 'Clarín' },
    { id: 'lanacion', name: 'La Nación' },
    { id: 'infobae', name: 'Infobae' },
    { id: 'canchallena', name: 'Cancha Llena' },
    { id: 'riverplateoficial', name: 'River Plate Oficial' },
];
export function getSourceById(id) {
    return commonSources.find(source => source.id === id);
}
