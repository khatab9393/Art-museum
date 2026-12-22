/** The Met's artist names -> [Turkish, English] as shown on the site. Names not listed are used unchanged. */
const NAMES = {
  'Jacques Louis David': ['Jacques-Louis David', 'Jacques-Louis David'],
  'Pieter Bruegel the Elder': ['Yaşlı Pieter Bruegel', 'Pieter Bruegel the Elder'],
  'Caravaggio (Michelangelo Merisi)': ['Caravaggio', 'Caravaggio'],
  'Rembrandt (Rembrandt van Rijn)': ['Rembrandt', 'Rembrandt'],
  'El Greco (Domenikos Theotokopoulos)': ['El Greco', 'El Greco'],
  'Velázquez (Diego Rodríguez de Silva y Velázquez)': ['Diego Velázquez', 'Diego Velázquez'],
  'Henri Rousseau (le Douanier)': ['Henri Rousseau', 'Henri Rousseau'],
  'Titian (Tiziano Vecellio)': ['Tiziano', 'Titian'],
  'Goya (Francisco de Goya y Lucientes)': ['Francisco Goya', 'Francisco Goya'],
  'Bronzino (Agnolo di Cosimo di Mariano)': ['Bronzino', 'Bronzino'],
  'Auguste Renoir': ['Pierre-Auguste Renoir', 'Pierre-Auguste Renoir'],
  'Joseph Mallord William Turner': ['J. M. W. Turner', 'J. M. W. Turner'],
  'Lucas Cranach the Elder': ['Yaşlı Lucas Cranach', 'Lucas Cranach the Elder'],
  'Edouard Manet': ['Édouard Manet', 'Édouard Manet'],
  'Michelangelo Buonarroti': ['Michelangelo', 'Michelangelo'],
  'Jean Honoré Fragonard': ['Jean-Honoré Fragonard', 'Jean-Honoré Fragonard'],
  'Jean Siméon Chardin': ['Jean Siméon Chardin', 'Jean Siméon Chardin'],
  'Jean Auguste Dominique Ingres': ['Jean-Auguste-Dominique Ingres', 'Jean-Auguste-Dominique Ingres'],
  'Raphael (Raffaello Sanzio or Santi)': ['Raffaello', 'Raphael'],
};

export const artistNames = (name) => NAMES[name] ?? [name, name];
