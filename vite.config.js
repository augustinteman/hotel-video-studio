import {defineConfig} from 'vite'
const pages=['index','creations','services','studio','faq','contact','experiences/ambre','experiences/ligne','experiences/altitude','experiences/nocturne']
export default defineConfig({build:{rollupOptions:{input:pages.map(page=>page+'.html')}}})
