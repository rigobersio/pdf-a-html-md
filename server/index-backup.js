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
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos PDF'), false);
        }
    }
});

// Función para convertir texto a HTML
const convertToHTML = (text, filename) => {
    const title = filename.replace('.pdf', '');

    // Limpiar y estructurar el texto
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);

    let html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            max-width: 900px;
            margin: 0 auto;
            padding: 30px;
            line-height: 1.8;
            color: #333;
            background-color: #fff;
        }
        .document-header {
            text-align: center;
            border-bottom: 3px solid #007bff;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        h1 {
            color: #007bff;
            font-size: 28px;
            margin-bottom: 10px;
            font-weight: 600;
        }
        h2 {
            color: #0056b3;
            font-size: 22px;
            margin-top: 30px;
            margin-bottom: 15px;
            padding-left: 10px;
            border-left: 4px solid #007bff;
        }
        h3 {
            color: #333;
            font-size: 18px;
            margin-top: 25px;
            margin-bottom: 12px;
        }
        p {
            margin-bottom: 15px;
            text-align: justify;
            font-size: 14px;
        }
        .info-section {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            border-left: 4px solid #17a2b8;
        }
        .form-field {
            display: inline-block;
            margin-right: 20px;
            margin-bottom: 10px;
        }
        .field-label {
            font-weight: 600;
            margin-right: 5px;
        }
        .field-line {
            border-bottom: 1px solid #666;
            display: inline-block;
            min-width: 200px;
            height: 20px;
        }
        ul {
            margin: 15px 0;
            padding-left: 30px;
        }
        li {
            margin-bottom: 8px;
            font-size: 14px;
        }
        .signature-section {
            margin-top: 40px;
            padding: 20px;
            border: 2px solid #dee2e6;
            border-radius: 8px;
            background-color: #f8f9fa;
        }
        .checkbox {
            margin-right: 8px;
        }
        .legal-text {
            font-style: italic;
            color: #666;
            font-size: 13px;
        }
    </style>
</head>
<body>
    <div class="document-header">
        <h1>${title}</h1>
    </div>
`;

    let currentSection = '';
    let inListMode = false;
    let listItems = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const nextLine = i + 1 < lines.length ? lines[i + 1] : '';

        // Detectar títulos y encabezados
        if (line.length < 80 && (line.includes('Information') || line.includes('Disclosure') ||
            line.includes('Consent') || line.includes('Acknowledgment') || line.includes('Signatures') ||
            line.match(/^[A-Z][a-zA-Z\s]+$/)) && !line.includes(':') && !line.includes('_')) {

            // Cerrar lista si estaba abierta
            if (inListMode) {
                html += createList(listItems);
                listItems = [];
                inListMode = false;
            }

            // Determinar nivel de encabezado
            if (line.length < 30 || line.includes('Eagle Statewide')) {
                html += `    <h2>${line}</h2>\n`;
            } else {
                html += `    <h3>${line}</h3>\n`;
            }
        }
        // Detectar campos de formulario
        else if (line.includes('_____') || line.includes(': _____')) {
            const parts = line.split(':');
            if (parts.length === 2) {
                html += `    <div class="form-field">\n`;
                html += `        <span class="field-label">${parts[0].trim()}:</span>\n`;
                html += `        <span class="field-line"></span>\n`;
                html += `    </div>\n`;
            } else {
                html += `    <p>${line}</p>\n`;
            }
        }
        // Detectar elementos de lista
        else if (line.match(/^[•\-\*]\s/) || line.match(/^\d+\.\s/) ||
            (line.length < 100 && nextLine && nextLine.match(/^[•\-\*]\s/))) {
            if (!inListMode) {
                inListMode = true;
                listItems = [];
            }
            listItems.push(line.replace(/^[•\-\*]\s/, '').replace(/^\d+\.\s/, ''));
        }
        // Texto regular
        else {
            // Cerrar lista si estaba abierta
            if (inListMode) {
                html += createList(listItems);
                listItems = [];
                inListMode = false;
            }

            // Detectar si es una sección especial
            if (line.includes('legal') || line.includes('statute') || line.includes('HIPAA')) {
                html += `    <div class="info-section">\n        <p class="legal-text">${line}</p>\n    </div>\n`;
            } else if (line.includes('Signature') && line.includes('_____')) {
                html += `    <div class="signature-section">\n        <p>${line}</p>\n    </div>\n`;
            } else {
                html += `    <p>${line}</p>\n`;
            }
        }
    }

    // Cerrar lista final si está abierta
    if (inListMode) {
        html += createList(listItems);
    }

    html += `</body>\n</html>`;
    return html;
};

// Función auxiliar para crear listas
const createList = (items) => {
    let listHtml = '    <ul>\n';
    items.forEach(item => {
        listHtml += `        <li>${item}</li>\n`;
    });
    listHtml += '    </ul>\n';
    return listHtml;
};

// Función para convertir texto a Markdown
const convertToMarkdown = (text, filename) => {
    const title = filename.replace('.pdf', '');
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);

    let markdown = `# ${title}\n\n`;
    markdown += `---\n\n`; // Separador

    let inListMode = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const nextLine = i + 1 < lines.length ? lines[i + 1] : '';

        // Detectar títulos y encabezados
        if (line.length < 80 && (line.includes('Information') || line.includes('Disclosure') ||
            line.includes('Consent') || line.includes('Acknowledgment') || line.includes('Signatures') ||
            line.match(/^[A-Z][a-zA-Z\s]+$/)) && !line.includes(':') && !line.includes('_')) {

            inListMode = false;

            // Determinar nivel de encabezado
            if (line.length < 30 || line.includes('Eagle Statewide')) {
                markdown += `\n## ${line}\n\n`;
            } else {
                markdown += `\n### ${line}\n\n`;
            }
        }
        // Detectar campos de formulario
        else if (line.includes('_____')) {
            inListMode = false;
            const cleanLine = line.replace(/_+/g, '\_\_\_\_\_\_\_\_\_\_');
            markdown += `**${cleanLine}**\n\n`;
        }
        // Detectar elementos de lista
        else if (line.match(/^[•\-\*]\s/) || line.match(/^\d+\.\s/) ||
            (line.length < 100 && nextLine && nextLine.match(/^[•\-\*]\s/))) {
            inListMode = true;
            const cleanItem = line.replace(/^[•\-\*]\s/, '').replace(/^\d+\.\s/, '');
            markdown += `- ${cleanItem}\n`;
        }
        // Texto regular
        else {
            if (inListMode) {
                markdown += '\n'; // Espaciado después de listas
                inListMode = false;
            }

            // Detectar texto legal o importante
            if (line.includes('legal') || line.includes('statute') || line.includes('HIPAA')) {
                markdown += `> *${line}*\n\n`;
            } else if (line.includes('⚖') || line.includes('✅')) {
                // Emojis especiales
                markdown += `**${line}**\n\n`;
            } else {
                markdown += `${line}\n\n`;
            }
        }
    }

    markdown += `\n---\n\n*Documento convertido desde PDF*`;
    return markdown;
};

// Endpoint para subir y convertir archivos PDF
app.post('/api/convert', upload.array('pdfs', 10), async (req, res) => {
    console.log('=== INICIO DE CONVERSIÓN ===');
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
                // Leer el archivo PDF
                const dataBuffer = await fs.readFile(file.path);
                const data = await pdfParse(dataBuffer);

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

                results.push({
                    originalName: file.originalname,
                    convertedName: outputFilename,
                    convertedPath: outputPath,
                    success: true
                });

                // Limpiar archivo temporal
                await fs.unlink(file.path);

            } catch (error) {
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

// Endpoint para descargar archivos convertidos como ZIP
app.post('/api/download-zip', async (req, res) => {
    try {
        const { files } = req.body; // Array de nombres de archivos convertidos

        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No se especificaron archivos para descargar' });
        }

        // Configurar el archivo ZIP
        const zipName = `converted-files-${Date.now()}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);

        const archive = archiver('zip', {
            zlib: { level: 9 } // Compresión máxima
        });

        // Manejar errores del archivador
        archive.on('error', (err) => {
            console.error('Error en archivador:', err);
            res.status(500).json({ error: 'Error al crear el archivo ZIP' });
        });

        // Pipe del archivo al response
        archive.pipe(res);

        // Agregar archivos al ZIP
        for (const fileName of files) {
            const filePath = path.join('../converted', fileName);
            try {
                // Verificar que el archivo existe
                await fs.access(filePath);
                archive.file(filePath, { name: fileName });
            } catch (error) {
                console.warn(`Archivo no encontrado: ${fileName}`);
            }
        }

        // Finalizar el archivo ZIP
        archive.finalize();

    } catch (error) {
        console.error('Error al crear ZIP:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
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
