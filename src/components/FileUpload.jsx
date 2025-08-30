import React, { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import axios from 'axios'
import './FileUpload.css'

const FileUpload = ({ onConversionStart, onConversionComplete, onError, isLoading }) => {
    const [selectedFiles, setSelectedFiles] = useState([])
    const [format, setFormat] = useState('html')

    const onDrop = useCallback((acceptedFiles) => {
        const pdfFiles = acceptedFiles.filter(file => file.type === 'application/pdf')
        if (pdfFiles.length !== acceptedFiles.length) {
            onError('Solo se permiten archivos PDF')
            return
        }
        setSelectedFiles(prev => [...prev, ...pdfFiles])
    }, [onError])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf']
        },
        multiple: true
    })

    const handleConvert = async () => {
        if (selectedFiles.length === 0) {
            onError('Por favor selecciona al menos un archivo PDF')
            return
        }

        onConversionStart()

        const formData = new FormData()
        selectedFiles.forEach(file => {
            formData.append('pdfs', file)
        })
        formData.append('format', format)

        try {
            const response = await axios.post('/api/convert', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                },
                timeout: 30000 // 30 segundos de timeout
            })

            onConversionComplete(response.data)
            setSelectedFiles([]) // Limpiar archivos seleccionados después de la conversión
        } catch (error) {
            console.error('Error en conversión:', error)
            if (error.response?.data?.error) {
                onError(error.response.data.error)
            } else if (error.code === 'ECONNABORTED') {
                onError('La conversión tomó demasiado tiempo. Por favor intenta con archivos más pequeños.')
            } else {
                onError('Error al convertir los archivos. Asegúrate de que el servidor esté ejecutándose.')
            }
        }
    }

    const removeFile = (index) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index))
    }

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes'
        const k = 1024
        const sizes = ['Bytes', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    return (
        <div className="upload-section">
            <div className="card">
                <h2>Cargar Archivos PDF</h2>

                <div
                    {...getRootProps()}
                    className={`dropzone ${isDragActive ? 'dropzone-active' : ''} ${selectedFiles.length > 0 ? 'dropzone-has-files' : ''}`}
                >
                    <input {...getInputProps()} />
                    <div className="dropzone-content">
                        <div className="dropzone-icon">📄</div>
                        {isDragActive ? (
                            <p>Suelta los archivos PDF aquí...</p>
                        ) : (
                            <div>
                                <p><strong>Arrastra archivos PDF aquí</strong> o haz clic para seleccionar</p>
                                <p className="dropzone-subtitle">Se pueden cargar múltiples archivos PDF a la vez</p>
                            </div>
                        )}
                    </div>
                </div>

                {selectedFiles.length > 0 && (
                    <div className="file-list">
                        <h3>Archivos seleccionados ({selectedFiles.length})</h3>
                        <div className="file-items">
                            {selectedFiles.map((file, index) => (
                                <div key={index} className="file-item">
                                    <div className="file-info">
                                        <span className="file-name">{file.name}</span>
                                        <span className="file-size">{formatFileSize(file.size)}</span>
                                    </div>
                                    <button
                                        onClick={() => removeFile(index)}
                                        className="btn-remove"
                                        disabled={isLoading}
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="conversion-options">
                    <h3>Formato de salida</h3>
                    <div className="format-selector">
                        <label className={`format-option ${format === 'html' ? 'selected' : ''}`}>
                            <input
                                type="radio"
                                value="html"
                                checked={format === 'html'}
                                onChange={(e) => setFormat(e.target.value)}
                                disabled={isLoading}
                            />
                            <div className="format-card">
                                <div className="format-icon">🌐</div>
                                <div className="format-details">
                                    <strong>HTML</strong>
                                    <p>Formato web con estilos incluidos</p>
                                </div>
                            </div>
                        </label>

                        <label className={`format-option ${format === 'md' ? 'selected' : ''}`}>
                            <input
                                type="radio"
                                value="md"
                                checked={format === 'md'}
                                onChange={(e) => setFormat(e.target.value)}
                                disabled={isLoading}
                            />
                            <div className="format-card">
                                <div className="format-icon">📝</div>
                                <div className="format-details">
                                    <strong>Markdown</strong>
                                    <p>Formato de texto plano estructurado</p>
                                </div>
                            </div>
                        </label>
                    </div>
                </div>

                <div className="convert-section">
                    <button
                        className="btn btn-convert"
                        onClick={handleConvert}
                        disabled={selectedFiles.length === 0 || isLoading}
                    >
                        {isLoading ? (
                            <>
                                <span className="loading"></span>
                                Convirtiendo...
                            </>
                        ) : (
                            <>
                                🔄 Convertir a {format.toUpperCase()}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default FileUpload