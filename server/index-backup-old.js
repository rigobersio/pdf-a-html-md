const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
const archiver = require('archiver');
const pdfParse = require('pdf-parse');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Configurar multer para el almacenamiento de archivos
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, '../uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024, // 50MB por archivo
        files: 30 // Máximo 30 archivos para manejar lotes grandes
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos PDF'), false);
        }
    }
});

// Función para detectar y estructurar contenido de forma más inteligente
const analyzeDocumentStructure = (text) => {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    const structure = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const nextLine = i + 1 < lines.length ? lines[i + 1] : '';
        const prevLine = i > 0 ? lines[i - 1] : '';

        let type = 'paragraph';
        let content = line;
        let metadata = {};

        // Detectar título principal del documento
        if (i < 3 && line.length < 60 && !line.includes('_') && !line.includes(':')) {
            type = 'main-title';
        }
        // Detectar empresa/organización
        else if (line.includes('Insurance') || line.includes('Eagle Statewide') || line.match(/^[A-Z][a-z]+ [A-Z][a-z]+/)) {
            type = 'company';
        }
        // Detectar eslogan/tagline
        else if (line.startsWith('"') && line.endsWith('"')) {
            type = 'tagline';
        }
        // Detectar encabezados de sección
        else if ((line.includes('Information') || line.includes('Changes') || line.includes('Disclosure') ||
            line.includes('Consent') || line.includes('Signatures') || line.includes('Rights')) &&
            line.length < 80 && !line.includes('_')) {
            type = 'section-header';
        }
        // Detectar elementos de tabla (headers de columnas)
        else if (line.match(/^[A-Z][a-z]+\s+[A-Z][a-z]+.*[A-Z][a-z]+$/) && line.length > 30 && !line.includes('_')) {
            type = 'table-header';
            // Detectar columnas por espacios en blanco
            const columns = line.split(/\s{2,}/);
            metadata.columns = columns;
        }
        // Detectar filas de tabla con checkboxes
        else if (line.includes('☐') || (line.includes('Add') && line.includes('Remove') && line.includes('_'))) {
            type = 'table-row';
            // Extraer datos de la fila
            const parts = line.split(/\s{2,}|_+/);
            metadata.fields = parts.filter(p => p.trim().length > 0);
        }
        // Detectar campos de formulario
        else if (line.includes('_____') || line.includes(': _____')) {
            type = 'form-field';
            const parts = line.split(':');
            if (parts.length >= 2) {
                metadata.label = parts[0].trim();
                metadata.hasUnderline = true;
            }
        }
        // Detectar checkboxes
        else if (line.includes('☐') || line.includes('☑')) {
            type = 'checkbox';
            metadata.checked = line.includes('☑');
            metadata.label = line.replace(/☐|☑/g, '').trim();
        }
        // Detectar texto legal
        else if (line.includes('statute') || line.includes('HIPAA') || line.includes('compliance') ||
            line.includes('regulation') || line.length > 200) {
            type = 'legal-text';
        }
        // Detectar emojis especiales
        else if (line.includes('⚖') || line.includes('✅') || line.includes('⚠')) {
            type = 'highlighted';
        }

        structure.push({ type, content, metadata, lineNumber: i });
    }

    return structure;
};

// Función para escapar caracteres HTML y asegurar encoding correcto
const escapeHtml = (text) => {
    if (!text) return '';
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/\u00A0/g, '&nbsp;'); // Espacio no rompible
};

// Función para generar HTML estructurado basado en el análisis
const generateStructuredHTML = (structure, filename) => {
    const title = escapeHtml(filename.replace('.pdf', '').replace(/.*[\/\\]/, ''));

    let html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        * { box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
            max-width: 210mm;
            margin: 0 auto;
            padding: 20mm;
            line-height: 1.6;
            color: #333;
            background: #fff;
            font-size: 14px;
        }
        .document {
            background: white;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
            padding: 40px;
            border-radius: 8px;
        }
        .main-title {
            font-size: 24px;
            font-weight: 700;
            color: #2c3e50;
            text-align: center;
            margin: 0 0 10px 0;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .company {
            font-size: 20px;
            font-weight: 600;
            color: #3498db;
            text-align: center;
            margin: 5px 0 20px 0;
        }
        .tagline {
            font-style: italic;
            text-align: center;
            color: #7f8c8d;
            margin: 0 0 30px 0;
            font-size: 13px;
        }
        .section-header {
            font-size: 18px;
            font-weight: 600;
            color: #2c3e50;
            margin: 30px 0 15px 0;
            padding: 10px 0 5px 0;
            border-bottom: 2px solid #3498db;
            position: relative;
        }
        .section-header:before {
            content: '';
            position: absolute;
            bottom: -2px;
            left: 0;
            width: 50px;
            height: 2px;
            background: #e74c3c;
        }
        .form-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }
        .form-field {
            display: flex;
            align-items: center;
            margin: 8px 0;
        }
        .field-label {
            font-weight: 500;
            color: #2c3e50;
            margin-right: 10px;
            white-space: nowrap;
        }
        .field-input {
            flex: 1;
            border: none;
            border-bottom: 1px solid #333;
            padding: 2px 5px;
            background: transparent;
            min-width: 150px;
            font-family: inherit;
        }
        .table-container {
            margin: 20px 0;
            overflow-x: auto;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
            font-size: 12px;
        }
        .data-table th {
            background: #34495e;
            color: white;
            padding: 12px 8px;
            text-align: left;
            font-weight: 600;
            border: 1px solid #2c3e50;
        }
        .data-table td {
            padding: 10px 8px;
            border: 1px solid #bdc3c7;
            vertical-align: top;
        }
        .data-table tr:nth-child(even) {
            background: #f8f9fa;
        }
        .checkbox-group {
            display: flex;
            align-items: center;
            margin: 5px 0;
        }
        .checkbox {
            width: 16px;
            height: 16px;
            border: 2px solid #333;
            margin-right: 8px;
            display: inline-block;
            position: relative;
        }
        .checkbox.checked:after {
            content: '✓';
            position: absolute;
            top: -2px;
            left: 1px;
            font-weight: bold;
            color: #27ae60;
        }
        .legal-text {
            background: #f8f9fa;
            border-left: 4px solid #f39c12;
            padding: 15px;
            margin: 15px 0;
            font-size: 12px;
            line-height: 1.5;
            color: #5d6d7e;
        }
        .highlighted {
            background: linear-gradient(120deg, #a8edea 0%, #fed6e3 100%);
            padding: 10px 15px;
            border-radius: 5px;
            margin: 10px 0;
            font-weight: 500;
        }
        .signature-section {
            margin-top: 40px;
            padding: 20px;
            border: 2px solid #34495e;
            border-radius: 8px;
            background: #f8f9fa;
        }
        @media print {
            body { margin: 0; padding: 15mm; }
            .document { box-shadow: none; padding: 0; }
        }
    </style>
</head>
<body>
    <div class="document">
`;

    let currentTable = null;
    let tableRows = [];

    structure.forEach((item, index) => {
        const { type, content, metadata } = item;

        switch (type) {
            case 'main-title':
                html += `        <h1 class="main-title">${escapeHtml(content)}</h1>\n`;
                break;

            case 'company':
                html += `        <div class="company">${escapeHtml(content)}</div>\n`;
                break;

            case 'tagline':
                html += `        <div class="tagline">${escapeHtml(content)}</div>\n`;
                break;

            case 'section-header':
                // Cerrar tabla anterior si existe
                if (currentTable) {
                    html += generateTable(currentTable, tableRows);
                    currentTable = null;
                    tableRows = [];
                }
                html += `        <h2 class="section-header">${content}</h2>\n`;
                break;

            case 'table-header':
                currentTable = metadata.columns || [content];
                tableRows = [];
                break;

            case 'table-row':
                if (currentTable) {
                    tableRows.push(metadata.fields || [content]);
                } else {
                    html += `        <div class="checkbox-group">${content}</div>\n`;
                }
                break;

            case 'form-field':
                if (metadata.label) {
                    html += `        <div class="form-field">\n`;
                    html += `            <span class="field-label">${metadata.label}:</span>\n`;
                    html += `            <input type="text" class="field-input" />\n`;
                    html += `        </div>\n`;
                } else {
                    html += `        <div class="form-field">${content}</div>\n`;
                }
                break;

            case 'checkbox':
                const checkedClass = metadata.checked ? ' checked' : '';
                html += `        <div class="checkbox-group">\n`;
                html += `            <span class="checkbox${checkedClass}"></span>\n`;
                html += `            <span>${metadata.label}</span>\n`;
                html += `        </div>\n`;
                break;

            case 'legal-text':
                html += `        <div class="legal-text">${content}</div>\n`;
                break;

            case 'highlighted':
                html += `        <div class="highlighted">${content}</div>\n`;
                break;

            default:
                if (content.includes('Signature') && content.includes('_')) {
                    html += `        <div class="signature-section">${content}</div>\n`;
                } else {
                    html += `        <p>${content}</p>\n`;
                }
        }
    });

    // Cerrar tabla final si existe
    if (currentTable) {
        html += generateTable(currentTable, tableRows);
    }

    html += `    </div>\n</body>\n</html>`;
    return html;
};

// Función auxiliar para generar tablas
const generateTable = (headers, rows) => {
    let tableHtml = `        <div class="table-container">\n`;
    tableHtml += `            <table class="data-table">\n`;
    tableHtml += `                <thead>\n                    <tr>\n`;

    headers.forEach(header => {
        tableHtml += `                        <th>${escapeHtml(header)}</th>\n`;
    });

    tableHtml += `                    </tr>\n                </thead>\n`;
    tableHtml += `                <tbody>\n`;

    rows.forEach(row => {
        tableHtml += `                    <tr>\n`;
        row.forEach((cell, index) => {
            if (index < headers.length) {
                tableHtml += `                        <td>${escapeHtml(cell)}</td>\n`;
            }
        });
        tableHtml += `                    </tr>\n`;
    });

    tableHtml += `                </tbody>\n            </table>\n        </div>\n`;
    return tableHtml;
};

// Función para convertir texto a HTML (NUEVA VERSIÓN AVANZADA)
const convertToHTML = (text, filename) => {
    const structure = analyzeDocumentStructure(text);
    return generateStructuredHTML(structure, filename);
};

// Función para convertir texto a Markdown (MEJORADA)
const convertToMarkdown = (text, filename) => {
    const title = filename.replace('.pdf', '').replace(/.*[\/\\]/, '');
    const structure = analyzeDocumentStructure(text);

    let markdown = `# ${title}\n\n---\n\n`;

    structure.forEach(item => {
        const { type, content, metadata } = item;

        switch (type) {
            case 'main-title':
                markdown += `# ${content}\n\n`;
                break;
            case 'company':
                markdown += `**${content}**\n\n`;
                break;
            case 'tagline':
                markdown += `*${content}*\n\n`;
                break;
            case 'section-header':
                markdown += `## ${content}\n\n`;
                break;
            case 'form-field':
                if (metadata.label) {
                    markdown += `**${metadata.label}:** ___________\n\n`;
                } else {
                    markdown += `${content}\n\n`;
                }
                break;
            case 'checkbox':
                const checkSymbol = metadata.checked ? '[x]' : '[ ]';
                markdown += `${checkSymbol} ${metadata.label}\n\n`;
                break;
            case 'legal-text':
                markdown += `> ${content}\n\n`;
                break;
            case 'highlighted':
                markdown += `**${content}**\n\n`;
                break;
            default:
                markdown += `${content}\n\n`;
        }
    });

    markdown += `\n---\n\n*Documento convertido desde PDF*`;
    return markdown;
};

// Endpoint para subir y convertir archivos PDF
app.post('/api/convert', upload.array('pdfs', 30), async (req, res) => {
    console.log('=== INICIO DE CONVERSIÓN AVANZADA ===');
    console.log('Files recibidos:', req.files ? req.files.length : 0);
    console.log('Body:', req.body);

    try {
        const { format } = req.body; // 'html' o 'md'
        const files = req.files;

        console.log('Formato solicitado:', format);
        console.log('Archivos:', files);

        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No se subieron archivos' });
        }

        const results = [];

        for (const file of files) {
            try {
                console.log(`Procesando: ${file.originalname}`);

                // Leer el archivo PDF
                const dataBuffer = await fs.readFile(file.path);
                const data = await pdfParse(dataBuffer);

                console.log(`PDF parseado: ${data.numpages} páginas, ${data.text.length} caracteres`);

                // Convertir según el formato solicitado
                let convertedContent;
                let extension;

                if (format === 'html') {
                    convertedContent = convertToHTML(data.text, file.originalname);
                    extension = '.html';
                } else if (format === 'md') {
                    convertedContent = convertToMarkdown(data.text, file.originalname);
                    extension = '.md';
                } else {
                    throw new Error('Formato no válido');
                }

                // Guardar el archivo convertido
                const outputFilename = file.originalname.replace('.pdf', extension);
                const outputPath = path.join('../converted', outputFilename);
                await fs.writeFile(outputPath, convertedContent, 'utf8');

                console.log(`Conversión exitosa: ${outputFilename}`);

                results.push({
                    originalName: file.originalname,
                    convertedName: outputFilename,
                    convertedPath: outputPath,
                    success: true
                });

                // Limpiar archivo temporal
                await fs.unlink(file.path);

            } catch (error) {
                console.error(`Error convirtiendo ${file.originalname}:`, error.message);

                results.push({
                    originalName: file.originalname,
                    error: error.message,
                    success: false
                });

                // Limpiar archivo temporal en caso de error
                try {
                    await fs.unlink(file.path);
                } catch (unlinkError) {
                    console.error('Error al eliminar archivo temporal:', unlinkError);
                }
            }
        }

        res.json({
            message: 'Conversión completada',
            results: results,
            totalFiles: files.length,
            successfulConversions: results.filter(r => r.success).length
        });

    } catch (error) {
        console.error('Error en conversión:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Endpoint para descargar archivos convertidos como ZIP (SOLUCIÓN DEFINITIVA)
app.post('/api/download-zip', async (req, res) => {
    try {
        const { files } = req.body;

        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No se especificaron archivos para descargar' });
        }

        console.log('Creando ZIP con archivos:', files);

        // Configurar headers antes de enviar datos
        const zipName = `archivos-convertidos-${Date.now()}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Pragma', 'no-cache');

        // Crear archivador con configuración optimizada para compatibilidad
        const archive = archiver('zip', {
            zlib: { level: 1 }, // Compresión mínima para evitar problemas
            store: false // No usar modo store
        });

        // Manejar errores
        archive.on('error', (err) => {
            console.error('Error del archivador:', err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'Error al crear ZIP' });
            }
        });

        // Pipe directo al response
        archive.pipe(res);

        // Procesar archivos uno por uno
        let filesAdded = 0;
        for (const fileName of files) {
            const filePath = path.join('../converted', fileName);

            try {
                // Verificar que existe
                await fs.access(filePath);

                // Añadir archivo directamente desde el sistema de archivos
                archive.file(filePath, {
                    name: fileName,
                    prefix: '', // Sin prefijo de directorio
                });

                filesAdded++;
                console.log(`Archivo añadido: ${fileName}`);

            } catch (error) {
                console.warn(`Archivo no encontrado: ${fileName}`, error.message);
            }
        }

        if (filesAdded === 0) {
            return res.status(404).json({ error: 'No se encontraron archivos para comprimir' });
        }

        // Finalizar y enviar
        console.log(`Finalizando ZIP con ${filesAdded} archivos...`);
        archive.finalize();

    } catch (error) {
        console.error('Error general:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
});

// Endpoint para limpiar archivos convertidos
app.delete('/api/cleanup', async (req, res) => {
    try {
        const convertedDir = '../converted';
        const files = await fs.readdir(convertedDir);

        for (const file of files) {
            await fs.unlink(path.join(convertedDir, file));
        }

        res.json({ message: 'Archivos limpiados correctamente', filesDeleted: files.length });
    } catch (error) {
        console.error('Error al limpiar archivos:', error);
        res.status(500).json({ error: 'Error al limpiar archivos' });
    }
});

// Servir archivos estáticos del frontend en producción
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../dist')));

    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../dist/index.html'));
    });
}

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en puerto ${PORT}`);
});


