import React, { useState } from 'react'
import axios from 'axios'
import './ConversionResults.css'

const ConversionResults = ({ results, onReset }) => {
    const [isDownloading, setIsDownloading] = useState(false)

    const handleDownloadAll = async () => {
        const successfulFiles = results.results.filter(r => r.success).map(r => r.convertedName)

        if (successfulFiles.length === 0) {
            alert('No hay archivos convertidos exitosamente para descargar.')
            return
        }

        setIsDownloading(true)

        try {
            const response = await axios.post('/api/download-zip', {
                files: successfulFiles
            }, {
                responseType: 'arraybuffer', // Cambiar a arraybuffer para mejor manejo
                timeout: 120000, // 2 minutos para archivos grandes
                headers: {
                    'Accept': 'application/zip'
                }
            })

            // Crear blob con tipo específico
            const blob = new Blob([response.data], {
                type: 'application/zip'
            })

            // Crear un enlace de descarga
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `archivos-convertidos-${Date.now()}.zip`)
            link.style.display = 'none'
            document.body.appendChild(link)
            link.click()

            // Limpiar después de un breve delay
            setTimeout(() => {
                document.body.removeChild(link)
                window.URL.revokeObjectURL(url)
            }, 100)

        } catch (error) {
            console.error('Error al descargar:', error)
            alert('Error al descargar los archivos. Por favor intenta nuevamente.')
        } finally {
            setIsDownloading(false)
        }
    }

    const handleCleanup = async () => {
        try {
            await axios.delete('/api/cleanup')
            onReset()
        } catch (error) {
            console.error('Error al limpiar:', error)
            // Aún así reseteamos la interfaz
            onReset()
        }
    }

    const getStatusIcon = (success) => {
        return success ? '✅' : '❌'
    }

    const getStatusText = (success) => {
        return success ? 'Éxito' : 'Error'
    }

    const getStatusClass = (success) => {
        return success ? 'status-success' : 'status-error'
    }

    if (!results) return null

    const { totalFiles, successfulConversions, results: conversionResults } = results

    return (
        <div className="results-section">
            <div className="card">
                <div className="results-header">
                    <h2>Resultados de Conversión</h2>
                    <div className="results-summary">
                        <div className="summary-item">
                            <span className="summary-label">Total de archivos:</span>
                            <span className="summary-value">{totalFiles}</span>
                        </div>
                        <div className="summary-item">
                            <span className="summary-label">Conversiones exitosas:</span>
                            <span className="summary-value success">{successfulConversions}</span>
                        </div>
                        <div className="summary-item">
                            <span className="summary-label">Errores:</span>
                            <span className="summary-value error">{totalFiles - successfulConversions}</span>
                        </div>
                    </div>
                </div>

                <div className="results-list">
                    {conversionResults.map((result, index) => (
                        <div key={index} className={`result-item ${getStatusClass(result.success)}`}>
                            <div className="result-status">
                                <span className="status-icon">{getStatusIcon(result.success)}</span>
                                <span className="status-text">{getStatusText(result.success)}</span>
                            </div>

                            <div className="result-details">
                                <div className="original-file">
                                    <strong>Original:</strong> {result.originalName}
                                </div>
                                {result.success ? (
                                    <div className="converted-file">
                                        <strong>Convertido:</strong> {result.convertedName}
                                    </div>
                                ) : (
                                    <div className="error-message">
                                        <strong>Error:</strong> {result.error}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="results-actions">
                    {successfulConversions > 0 && (
                        <button
                            className="btn btn-success"
                            onClick={handleDownloadAll}
                            disabled={isDownloading}
                        >
                            {isDownloading ? (
                                <>
                                    <span className="loading"></span>
                                    Preparando descarga...
                                </>
                            ) : (
                                <>
                                    📥 Descargar todos ({successfulConversions} archivos)
                                </>
                            )}
                        </button>
                    )}

                    <button
                        className="btn btn-secondary"
                        onClick={handleCleanup}
                        disabled={isDownloading}
                    >
                        🗑️ Nueva conversión
                    </button>
                </div>

                {successfulConversions > 0 && (
                    <div className="download-info">
                        <p>
                            <strong>💡 Nota:</strong> Los archivos se descargarán en un archivo ZIP.
                            Los archivos HTML incluyen estilos CSS integrados para una mejor visualización.
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default ConversionResults