import {defineConfig} from 'vite'
const pages=['index','creations','services','studio','faq','contact','experiences/mineral','experiences/altitude','experiences/nocturne']
export default defineConfig({build:{rollupOptions:{input:pages.map(page=>page+'.html')}}})
