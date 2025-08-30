import { useState } from 'react'
import FileUpload from './components/FileUpload'
import ConversionResults from './components/ConversionResults'
import Header from './components/Header'
import './App.css'

function App() {
  const [conversionResults, setConversionResults] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleConversionComplete = (results) => {
    setConversionResults(results)
    setIsLoading(false)
    setError(null)
  }

  const handleConversionStart = () => {
    setIsLoading(true)
    setError(null)
    setConversionResults(null)
  }

  const handleError = (errorMessage) => {
    setError(errorMessage)
    setIsLoading(false)
  }

  const handleReset = () => {
    setConversionResults(null)
    setError(null)
    setIsLoading(false)
  }

  return (
    <div className="app">
      <Header />
      <div className="container">
        {error && (
          <div className="alert alert-error">
            <strong>Error:</strong> {error}
          </div>
        )}

        <FileUpload
          onConversionStart={handleConversionStart}
          onConversionComplete={handleConversionComplete}
          onError={handleError}
          isLoading={isLoading}
        />

        {conversionResults && (
          <ConversionResults
            results={conversionResults}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  )
}

export default App
