import React, { useState } from 'react'
import axios from 'axios'
import './FileUpload.css'

const FileUpload = ({ onConversionStart, onConversionComplete, onError, isLoading }) => {
    const [selectedFiles, setSelectedFiles] = useState([])
    const [selectedForConversion, setSelectedForConversion] = useState(new Set())
    const [format, setFormat] = useState('html')

    const handleFileSelect = (event) => {
        const files = Array.from(event.target.files)
        const pdfFiles = files.filter(file => file.type === 'application/pdf')

        if (pdfFiles.length !== files.length) {
            onError('Solo se permiten archivos PDF')
            return
        }

        // Agregar archivos a los existentes
        setSelectedFiles(prev => {
            const newFiles = [...prev, ...pdfFiles]
            // Automáticamente seleccionar los nuevos archivos para conversión
            setSelectedForConversion(prevSelected => {
                const newSelected = new Set(prevSelected)
                pdfFiles.forEach((_, index) => {
                    newSelected.add(prev.length + index)
                })
                return newSelected
            })
            return newFiles
        })

        // Limpiar el input para poder seleccionar los mismos archivos de nuevo
        event.target.value = ''
    }

    const handleConvert = async () => {
        const filesToConvert = selectedFiles.filter((_, index) => selectedForConversion.has(index))

        if (filesToConvert.length === 0) {
            onError('Por favor selecciona al menos un archivo para convertir')
            return
        }

        // Limitar a 30 archivos para evitar sobrecarga
        if (filesToConvert.length > 30) {
            onError('Máximo 30 archivos por conversión. Por favor reduce tu selección.')
            return
        }

        onConversionStart()

        const formData = new FormData()
        filesToConvert.forEach(file => {
            formData.append('pdfs', file)
        })
        formData.append('format', format)

        try {
            const response = await axios.post('/api/convert', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                },
                timeout: 120000 // 2 minutos para lotes grandes de archivos
            })

            onConversionComplete(response.data)

            // Eliminar archivos convertidos exitosamente de la lista
            const successfulFiles = response.data.results
                .filter(result => result.success)
                .map(result => result.originalName)

            setSelectedFiles(prev => prev.filter(file => !successfulFiles.includes(file.name)))
            setSelectedForConversion(new Set()) // Limpiar selección
        } catch (error) {
            console.error('Error en conversión:', error)
            if (error.response?.data?.error) {
                onError(error.response.data.error)
            } else if (error.code === 'ECONNABORTED') {
                onError('La conversión tomó demasiado tiempo. Reduce el número de archivos o usa archivos más pequeños.')
            } else {
                onError('Error al convertir los archivos. Verifica tu conexión y que el servidor esté ejecutándose.')
            }
        }
    }

    const clearAllFiles = () => {
        setSelectedFiles([])
        setSelectedForConversion(new Set())
    }

    const toggleFileSelection = (index) => {
        setSelectedForConversion(prev => {
            const newSelected = new Set(prev)
            if (newSelected.has(index)) {
                newSelected.delete(index)
            } else {
                newSelected.add(index)
            }
            return newSelected
        })
    }

    const toggleSelectAll = () => {
        if (selectedForConversion.size === selectedFiles.length) {
            // Deseleccionar todos
            setSelectedForConversion(new Set())
        } else {
            // Seleccionar todos
            setSelectedForConversion(new Set(selectedFiles.map((_, index) => index)))
        }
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
                <h2>📄 Cargar Archivos PDF</h2>

                <div className="file-input-section">
                    <label htmlFor="file-input" className="file-input-label">
                        <div className="file-input-content">
                            <div className="file-input-icon">📁</div>
                            <div className="file-input-text">
                                <p><strong>Seleccionar archivos PDF</strong></p>
                                <p className="file-input-subtitle">Haz clic para seleccionar uno o múltiples archivos PDF</p>
                            </div>
                        </div>
                    </label>
                    <input
                        id="file-input"
                        type="file"
                        multiple
                        accept=".pdf,application/pdf"
                        onChange={handleFileSelect}
                        disabled={isLoading}
                        style={{ display: 'none' }}
                    />
                </div>

                {selectedFiles.length > 0 && (
                    <div className="file-list">
                        <div className="file-list-header">
                            <h3>📋 Archivos seleccionados ({selectedFiles.length})</h3>
                            <div className="selection-info">
                                <span className="selected-count">
                                    {selectedForConversion.size} de {selectedFiles.length} para convertir
                                </span>
                            </div>
                            {selectedFiles.length > 30 && (
                                <div className="warning-badge">
                                    ⚠️ Máximo 30 archivos
                                </div>
                            )}
                            <div className="file-actions">
                                <button
                                    onClick={toggleSelectAll}
                                    className="btn-select-all"
                                    disabled={isLoading || selectedFiles.length === 0}
                                >
                                    {selectedForConversion.size === selectedFiles.length ? '☑️ Deseleccionar todos' : '☐ Seleccionar todos'}
                                </button>
                                <button
                                    onClick={clearAllFiles}
                                    className="btn-clear-all"
                                    disabled={isLoading}
                                >
                                    🗑️ Limpiar todo
                                </button>
                            </div>
                        </div>
                        <div className="file-items">
                            {selectedFiles.map((file, index) => (
                                <div key={index} className={`file-item ${selectedForConversion.has(index) ? 'selected' : ''}`}>
                                    <div className="file-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={selectedForConversion.has(index)}
                                            onChange={() => toggleFileSelection(index)}
                                            disabled={isLoading}
                                            id={`file-${index}`}
                                        />
                                        <label htmlFor={`file-${index}`} className="checkbox-label">
                                            {selectedForConversion.has(index) ? '☑️' : '☐'}
                                        </label>
                                    </div>
                                    <div className="file-icon">📄</div>
                                    <div className="file-info">
                                        <span className="file-name">{file.name}</span>
                                        <span className="file-size">{formatFileSize(file.size)}</span>
                                    </div>
                                    <div className="file-status">
                                        <span className={`status ${selectedForConversion.has(index) ? 'status-selected' : 'status-ready'}`}>
                                            {selectedForConversion.has(index) ? '✓ Seleccionado' : '○ Disponible'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="conversion-options">
                    <h3>🎯 Formato de salida</h3>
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
                                    <p>Formato web con estilos profesionales</p>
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
                                    <p>Formato de texto estructurado</p>
                                </div>
                            </div>
                        </label>
                    </div>
                </div>

                <div className="convert-section">
                    <button
                        className="btn btn-convert"
                        onClick={handleConvert}
                        disabled={selectedForConversion.size === 0 || selectedForConversion.size > 30 || isLoading}
                    >
                        {isLoading ? (
                            <>
                                <span className="loading"></span>
                                Convirtiendo {selectedForConversion.size} archivo{selectedForConversion.size > 1 ? 's' : ''}...
                            </>
                        ) : (
                            <>
                                🚀 Convertir {selectedForConversion.size > 0 ? `${selectedForConversion.size} archivo${selectedForConversion.size > 1 ? 's' : ''}` : ''} a {format.toUpperCase()}
                            </>
                        )}
                    </button>
                    {selectedForConversion.size > 30 && (
                        <p className="convert-warning">
                            ⚠️ Reduce la selección a máximo 30 archivos para poder convertir
                        </p>
                    )}
                    {selectedForConversion.size === 0 && selectedFiles.length > 0 && (
                        <p className="convert-info">
                            📁 Selecciona los archivos que deseas convertir usando los checkboxes
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

export default FileUpload