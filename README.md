# Evaluación para Fundación Equilibri
¡Bienvenido a Equilibri! Muchas gracias por dedicarnos tu tiempo para esta tarea. 🙏

## 📋 Objetivo
En esta tarea, crearás una aplicación que consta de una API y una interfaz que llama a esa API y representa un gráfico animado de emisiones de carbono.

El objetivo no es crear la aplicación más completa, sino comprender cómo resuelves los problemas y cómo codificas. Al entregar la aplicación, analizaremos tus soluciones, decisiones y proceso de pensamiento.

## 🚀 Inicio Rápido

### Instalar
Asegúrate de tener instalado Node 18 o superior:
```bash
npm install
# Copiar .env con tu API_KEY
cp .env.example .env
```

### Ejecutar
El proyacto se recarga automáticamente al cambiar el código. El backend se ejecuta en el puerto 5000:

**Terminal 1 - Backend:**
```bash
npm start
```

**Terminal 2 - Frontend (en carpeta frontend/):**
```bash
cd frontend
npm run dev
```

Accede a la aplicación en **http://localhost:5174**

### Pruebas
Para ejecutar pruebas, asegúrate que el backend esté en ejecución:
```bash
npm test
```

## 🏗️ Arquitectura

### Backend (Express.js)
**Archivo:** `index.js`, `footprintApi.js`

**Características:**
- **API `/api/emissions?limit=X`**: Retorna datos de emisiones de carbono por país y año
- **Caching**: Map en memoria con TTL de 5 minutos para reducir carga en API upstream
- **Retry Logic**: Exponential backoff (250-400ms) para tolerar fallos transitorios
- **Rate Limiting**: 100ms de delay entre requests a respeto de límites de API external
- **Logging**: Trazabilidad completa de operaciones, errores y performance

**Decisiones de Diseño:**
- Sin base de datos (cache en memoria es suficiente para el scope actual)
- Map en lugar de Array para clave-valor eficiente por countryCode
- Función `withRetry()` genérica para reutilización en diferentes endpoints

### Frontend (React 18 + Vite)
**Carpeta:** `frontend/src/`

**Estructura:**
```
frontend/src/
├── components/
│   ├── Row.jsx           # Componente memoizado para filas del gráfico
│   └── ErrorBoundary.jsx # Captura de errores de React
├── hooks/
│   └── useEmissions.js   # Custom hook para lógica de carga de datos
├── utils/
│   ├── constants.js      # Constantes centralizadas
│   └── formatters.js     # Funciones de formateo reutilizable
├── App.jsx               # Componente principal
└── App.css              # Estilos (CSS nativo, sin frameworks)
```

**Características:**
- **Carga Progresiva**: Carga 40 países primero (~4s), mostrar datos, luego 120 en background
- **Animaciones Suaves**: requestAnimationFrame + easing cúbico (sin librerías)
- **Responsive Design**: Breakpoint en 760px para mobile/desktop
- **Accesibilidad**: Etiquetas semánticas, aria-labels, roles ARIA
- **Performance**: React.memo para evitar re-renders innecesarios

**Decisiones de Diseño:**
- React hooks para simplicidad (useState, useEffect, useMemo, memo)
- CSS puro para animaciones (no styled-components, Tailwind, etc.)
- Separación de responsabilidades: hooks, componentes, utilidades
- Memoización estratégica solo donde es necesaria

### Comunicación Backend-Frontend
**Vite Dev Server Proxy** (`frontend/vite.config.js`):
```javascript
proxy: {
  '/api': 'http://127.0.0.1:5000'
}
```
Permite que requests a `/api/*` se proxean al backend sin CORS concerns en desarrollo.

## 🧪 Testing

**Archivo:** `tests/index.spec.js`

**Cobertura:**
- Endpoints HTTP (GET /, GET /api/emissions)
- Validación de parámeters (limit, defaults, caps)
- Estructura de datos (campos requeridos, tipos)
- Restricciones (valores no-negativos, orden temporal)
- Performance (respuesta < 30s para 120 países)

**Ejecutar:**
```bash
npm test
```

## 📦 Dependencias

### Backend
- `express` - Framework web
- `dotenv` - Variables de entorno
- `axios` - HTTP client para Footprint Network API
- `body-parser` - Middleware para parsing JSON

### Frontend
- `react` - Librería UI
- `vite` - Bundler y dev server

### Development
- `mocha` - Test framework
- `assert` - Assertions para tests

## 🎨 Diseño Visual

**Paleta de Colores:**
- Turquesa primario: `#177879`
- Gris neutral: `#ececef`
- Tonos de barra: 6 niveles de turquesa para degradación visual

**Tipografía:**
- Fuente: Inter (Google Fonts)
- Pesos: 300, 400, 500, 600

**Animaciones:**
- Bar transitions: 860ms cubic-bezier(0.25, 0.46, 0.45, 0.94)
- Row fade-in: 360ms, staggered 45ms per row
- Counter tween: 900ms easeOutCubic
- Frame change: 1600ms interval

## 🔍 Decisiones Clave

### 1. Sin Librerías Externas
❌ **No usamos:** Chart.js, Recharts, D3, Framer Motion, Tailwind, styled-components
✅ **Razón:** Demostrar habilidades de programación manual (CSS, DOM, animaciones, diseño)

### 2. Carga Progresiva (40 → 120 países)
**Razón:** Mejor UX - mostrar datos rápido (4s) en lugar de esperar 12+ segundos

### 3. Componentes Funcionales + Hooks
**Razón:** Más simple, más legible, menos boilerplate que class components

### 4. Map para Cache
**Razón:** O(1) lookup por countryCode, más eficiente que Array.filter()

### 5. Custom Hook useEmissions
**Razón:** Separación de lógica de carga, reutilizable y testeable

## 📊 Métricas de Performance

| Métrica | Valor | Objetivo |
|---------|-------|----------|
| Time to First Paint | ~4s | < 5s |
| Full Load (120 países) | ~8-10s | < 15s |
| Re-render (cambio año) | 16ms | < 60ms |
| Bundle Size (gzip) | 62KB | < 100KB |

## 🐛 Troubleshooting

**Q: "API_KEY is missing"**
A: Copiar `.env` con tu clave. Formato debe ser: `API_KEY=tu_clave_aqui`

**Q: "address already in use :::5000"**
A: El puerto 5000 está en uso. Detener otro proceso o usar diferente puerto.

**Q: Tests fallan cuando server no corre**
A: Ejecutar en Terminal 1: `npm start`

## 📝 Commits Recomendados

```bash
git commit -m "feat: Add emissions API with caching and retry logic"
git commit -m "refactor: Extract Row component and useEmissions hook"
git commit -m "feat: Implement animated chart with React and CSS"
git commit -m "test: Enhance API endpoint validation tests"
git commit -m "perf: Optimize frontend with progressive data loading"
git commit -m "a11y: Add ARIA labels and semantic HTML"
```

# Tareas
Lea todas las tareas con detenimiento para comprender el alcance completo de esta evaluación.

## Tarea 1: Crear una API que devuelva la emisión total por país y año

Para obtener los datos para esta nueva API, utilice la [API](https://data.footprintnetwork.org/#/api) ya configurada. Úsela de la siguiente manera:

```js
import footprintApi from './footprintApi'

// get all countries and their countryCodes
await footprintApi.getCountries()

// this will give you carbon data per year for that country
await footprintApi.getDataForCountry(countryCode)

```

El número de emisiones se representa en el json del país como carbon, este es el número que estás buscando.

Nota: hay límites de ejecución (desconocidos) en la API que deberás tomar en cuenta en tu código.


## Tarea 2: Escribir pruebas
Escriba pruebas para asegurarse de que su API funcione como se espera.

## Tarea 3: Crear un gráfico animado
Cree un gráfico según este ejemplo, pero ajústelo según el diseño de Figma. El gráfico itera por los años disponibles y muestra, para cada año, una lista de países ordenados por sus emisiones. Tenga en cuenta que algunos países no tienen datos para un año específico.
![https://miro.medium.com/max/1600/1*37uCN6y1WyLukxwCadhWRw.gif](https://miro.medium.com/max/1600/1*37uCN6y1WyLukxwCadhWRw.gif)

Obtén [este archivo Figma](https://www.figma.com/file/WJ1BvQzvFchIFxo67iIywi/Altruistiq-frontend-hiring-task) para comenzar.

La fuente utilizada es
```
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap')
```

Requisitos:
- Use componentes, DOM nativo o D3 para crear el gráfico.
- No uses bibliotecas: Ni de gráficos, css, componentes, animaciones ni caché. La idea es que demuestres tus habilidades codificando manualmente.
- El gráfico debe ser responsive, pruébelo cambiando el tamaño de la ventana.
- Calcular y mostrar las emisiones totales mundiales por año en la página (tal y como aparece en el figma).

# Entrega tu resultado
Proporciona un repositorio Git con tu código y envíanos la URL. Asegúrate de realizar los commits antes de la hora prevista.
