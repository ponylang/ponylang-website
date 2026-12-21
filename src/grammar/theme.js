export const theme = {
  name: 'pony-site',
  type: 'dark',
  colors: { 'editor.foreground': '#fff3dc', 'editor.background': '#322a23' },
  tokenColors: [
    { scope: ['keyword', 'storage', 'entity.name.tag'], settings: {foreground: '#ffc369'} },
    { scope: ['string', 'constant'], settings: {foreground: '#bcdfa6'} },
    { scope: ['comment'], settings: {foreground: '#d4c4af', fontStyle: 'italic'} },
    { scope: ['entity.name', 'support'], settings: {foreground: '#a4dced'} },
  ],
}
