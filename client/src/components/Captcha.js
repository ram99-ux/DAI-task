import { useEffect, useRef, useState } from 'react'
import { getCaptchaConfig } from '../api/auth.api'

let scriptPromise = null

function loadCaptchaScript() {
  if (!scriptPromise) {
    scriptPromise = new Promise(function (resolve, reject) {
      if (window.grecaptcha && window.grecaptcha.render) {
        resolve()
        return
      }

      const script = document.createElement('script')
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit'
      script.async = true
      script.defer = true
      script.onload = function () {
        resolve()
      }
      script.onerror = function () {
        scriptPromise = null
        reject(new Error('Could not load the captcha'))
      }

      document.head.appendChild(script)
    })
  }

  return scriptPromise
}

export default function Captcha({ onChange, resetKey = 0 }) {
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)
  const onChangeRef = useRef(onChange)
  const [error, setError] = useState('')

  useEffect(
    function () {
      onChangeRef.current = onChange
    },
    [onChange]
  )

  useEffect(function () {
    let active = true

    getCaptchaConfig()
      .then(function (config) {
        return loadCaptchaScript().then(function () {
          return config
        })
      })
      .then(function (config) {
        if (!active) return
        if (widgetIdRef.current !== null) return
        if (!containerRef.current) return

        widgetIdRef.current = window.grecaptcha.render(containerRef.current, {
          sitekey: config.siteKey,
          callback: function (token) {
            onChangeRef.current(token)
          },
          'expired-callback': function () {
            onChangeRef.current('')
          },
          'error-callback': function () {
            onChangeRef.current('')
          }
        })
      })
      .catch(function () {
        if (!active) return
        setError('Captcha could not load. Check your connection and refresh the page.')
      })

    return function () {
      active = false
    }
  }, [])

  useEffect(
    function () {
      if (resetKey === 0) return
      if (widgetIdRef.current === null) return

      window.grecaptcha.reset(widgetIdRef.current)
      onChangeRef.current('')
    },
    [resetKey]
  )

  return (
    <div className="captcha">
      <div ref={containerRef} />
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  )
}
