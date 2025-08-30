# 📄 PDF a HTML/MD - Conversor Avanzado

> Aplicación web autocontenida para convertir archivos PDF a HTML o Markdown con análisis estructural avanzado

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

## ✨ Características Principales

- 🎯 **Conversión Inteligente**: Algoritmo avanzado de análisis estructural de documentos
- 📱 **Interfaz Moderna**: React con drag & drop y diseño responsive
- 🔄 **Procesamiento en Lotes**: Convierte múltiples archivos PDF simultáneamente
- 📦 **Descarga en ZIP**: Descarga todos los archivos convertidos en un solo archivo
- 🎨 **HTML Profesional**: Genera documentos con CSS moderno y campos interactivos
- 📝 **Markdown Estructurado**: Preserva la jerarquía y formato del documento original
- 🌐 **Autocontenida**: No requiere servicios externos ni APIs de terceros

## 🚀 Tecnologías Utilizadas

### Frontend
- **React 19** - Biblioteca de interfaz de usuario
- **Vite** - Herramienta de desarrollo y build
- **React Dropzone** - Drag & drop de archivos
- **Axios** - Cliente HTTP para comunicación con el backend

### Backend
- **Node.js** - Runtime de JavaScript
- **Express** - Framework web minimalista
- **Multer** - Middleware para manejo de archivos
- **pdf-parse** - Extracción de texto de archivos PDF
- **Archiver** - Creación de archivos ZIP

## 📋 Prerrequisitos

- Node.js 18 o superior
- npm 8 o superior
- Navegador web moderno (Chrome, Firefox, Safari, Edge)

## 🛠️ Instalación

1. **Clonar el repositorio**
   ```bash
   git clone https://github.com/tu-usuario/pdf-a-html-md.git
   cd pdf-a-html-md
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Iniciar la aplicación**
   ```bash
   # Opción 1: Iniciar frontend y backend simultáneamente
   npm run start:full
   
   # Opción 2: Iniciar por separado
   npm run server      # Backend en puerto 3001
   npm run dev         # Frontend en puerto 5173
   ```

4. **Abrir en el navegador**
   - Ir a `http://localhost:5173`

## 🎮 Uso de la Aplicación

### Paso 1: Cargar Archivos PDF
- **Drag & Drop**: Arrastra uno o varios archivos PDF al área de carga
- **Clic para Seleccionar**: Haz clic en el área de carga para abrir el selector de archivos
- **Vista Previa**: Los archivos seleccionados se muestran con nombre y tamaño
- **Gestión**: Puedes eliminar archivos individuales antes de convertir

### Paso 2: Seleccionar Formato de Salida
- **HTML**: Genera documentos web con estilos CSS profesionales y campos interactivos
- **Markdown**: Crea archivos .md estructurados con jerarquía preservada

### Paso 3: Conversión
- Haz clic en **"Convertir"**
- El progreso se muestra en tiempo real
- Se procesan todos los archivos en lote

### Paso 4: Descarga
- **Descarga Individual**: Cada archivo se convierte por separado
- **Descarga en ZIP**: Todos los archivos convertidos en un solo archivo comprimido
- **Gestión de Resultados**: Vista de éxitos y errores por archivo

## 🧠 Algoritmo de Conversión Avanzado

### Análisis Estructural Inteligente

La aplicación utiliza un algoritmo propietario que analiza el contenido del PDF y detecta automáticamente:

#### 📋 Elementos Detectados
- **Títulos Principales** (`main-title`): Encabezados del documento
- **Información de Empresa** (`company`): Nombres de organizaciones y datos corporativos
- **Eslóganes** (`tagline`): Frases entre comillas y textos promocionales
- **Encabezados de Sección** (`section-header`): Divisiones del documento
- **Campos de Formulario** (`form-field`): Elementos con espacios en blanco para completar
- **Checkboxes** (`checkbox`): Elementos de selección múltiple
- **Texto Legal** (`legal-text`): Contenido de términos y condiciones
- **Contenido Destacado** (`highlighted`): Texto con emojis especiales

#### 🎨 Conversión a HTML
- **Estructura Semántica**: Cada elemento se convierte en HTML apropiado
- **CSS Moderno**: Estilos profesionales con tipografía avanzada
- **Campos Interactivos**: Los espacios en blanco se convierten en `<input>` funcionales
- **Diseño Responsive**: Compatible con dispositivos móviles y desktop
- **Formato Documento**: Layout tipo A4 con márgenes y sombras

#### 📝 Conversión a Markdown
- **Jerarquía Preservada**: Títulos y subtítulos mantienen su nivel
- **Formato Estructurado**: Listas, énfasis y citas correctamente formateadas
- **Campos de Formulario**: Representados como texto con espacios de relleno
- **Metadatos**: Información adicional sobre el documento original

## 📁 Estructura del Proyecto

```
pdf-a-html-md/
├── 📂 src/                    # Código fuente del frontend
│   ├── 📂 components/         # Componentes React
│   │   ├── FileUpload.jsx     # Componente de carga de archivos
│   │   ├── ConversionResults.jsx # Resultados de conversión
│   │   └── Header.jsx         # Encabezado de la aplicación
│   ├── App.jsx               # Componente principal
│   ├── App.css               # Estilos de la aplicación
│   └── index.css             # Estilos globales
├── 📂 server/                 # Código fuente del backend
│   ├── index.js              # Servidor Express principal
│   └── package.json          # Dependencias del servidor
├── 📂 public/                 # Archivos estáticos
│   └── favicon.svg           # Icono de la aplicación
├── 📂 uploads/                # Archivos PDF temporales
├── 📂 converted/              # Archivos convertidos
├── package.json              # Configuración del proyecto
├── vite.config.js            # Configuración de Vite
└── README.md                 # Este archivo
```

## 🔧 Scripts Disponibles

```bash
# Desarrollo
npm run dev                   # Inicia el frontend (puerto 5173)
npm run server               # Inicia el backend (puerto 3001)
npm run server:dev           # Backend con recarga automática
npm run start:full           # Frontend + Backend simultáneamente

# Producción
npm run build                # Construye la aplicación para producción
npm run preview              # Vista previa de la build de producción

# Calidad de código
npm run lint                 # Verifica el código con ESLint
```

## 🌐 API Endpoints

### `POST /api/convert`
Convierte archivos PDF a HTML o Markdown

**Parámetros:**
- `pdfs`: Array de archivos PDF (multipart/form-data)
- `format`: Formato de salida ('html' o 'md')

**Respuesta:**
```json
{
  "message": "Conversión completada",
  "results": [
    {
      "originalName": "documento.pdf",
      "convertedName": "documento.html",
      "success": true
    }
  ],
  "totalFiles": 1,
  "successfulConversions": 1
}
```

### `POST /api/download-zip`
Crea un archivo ZIP con los archivos convertidos

**Parámetros:**
```json
{
  "files": ["documento1.html", "documento2.md"]
}
```

**Respuesta:** Archivo ZIP descargable

### `DELETE /api/cleanup`
Limpia los archivos convertidos del servidor

## ⚡ Optimizaciones de Rendimiento

- **Procesamiento Asíncrono**: Conversión en paralelo de múltiples archivos
- **Streaming de Archivos**: Descarga eficiente de archivos ZIP
- **Limpieza Automática**: Eliminación de archivos temporales
- **Timeout Configurado**: Prevención de bloqueos en archivos grandes
- **Compresión ZIP**: Máxima compresión para descargas rápidas

## 🔒 Seguridad

- **Validación de Archivos**: Solo acepta archivos PDF válidos
- **Límite de Archivos**: Máximo 10 archivos por conversión
- **Sanitización**: Limpieza de nombres de archivos
- **CORS Configurado**: Acceso controlado desde el frontend
- **Manejo de Errores**: Respuestas seguras sin exposición de información sensible

## 🐛 Solución de Problemas

### Error: "No se pueden convertir los archivos"
- Verificar que ambos servidores estén ejecutándose (3001 y 5173)
- Comprobar que los archivos sean PDFs válidos
- Revisar la consola del navegador para errores específicos

### Error: "Servidor no disponible"
- Ejecutar `npm run server` para iniciar el backend
- Verificar que el puerto 3001 esté disponible
- Comprobar firewall y antivirus

### Archivos no se descargan
- Verificar permisos de descarga en el navegador
- Comprobar bloqueadores de pop-ups
- Intentar con un navegador diferente

### Problemas de rendimiento
- Reducir el número de archivos por lote
- Utilizar archivos PDF más pequeños
- Cerrar otras aplicaciones que consuman memoria

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu funcionalidad (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 🙏 Agradecimientos

- [pdf-parse](https://www.npmjs.com/package/pdf-parse) - Extracción de texto de PDFs
- [React Dropzone](https://react-dropzone.js.org/) - Componente de drag & drop
- [Archiver](https://www.npmjs.com/package/archiver) - Creación de archivos ZIP
- [Express](https://expressjs.com/) - Framework web para Node.js

---

**Desarrollado con ❤️ para facilitar la conversión de documentos PDF**

¿Tienes preguntas o sugerencias? ¡Abre un issue en GitHub!