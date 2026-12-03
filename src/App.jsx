import { useEffect, useState } from 'react'
import { analyzePrompt, enhancePrompt, getHealth } from './api.js'
import './App.css'

const KEY_VALUE_FIELDS = {
  intent: { label: 'Intent', placeholder: 'Action or outcome' },
  task: { label: 'Task', placeholder: 'What should be created or done?' },
  domain: { label: 'Domain', placeholder: 'Subject area' },
  goal: { label: 'Goal', placeholder: 'Desired result' },
  target_audience: { label: 'Target audience', placeholder: 'Who is this for?', isList: true },
  technologies: { label: 'Technologies', placeholder: 'Tools or technologies', isList: true },
  programming_languages: { label: 'Programming languages', placeholder: 'Languages', isList: true },
  frameworks: { label: 'Frameworks', placeholder: 'Frameworks', isList: true },
  databases: { label: 'Databases', placeholder: 'Data stores', isList: true },
  features: { label: 'Features', placeholder: 'Requested features', isList: true },
  constraints: { label: 'Constraints', placeholder: 'Requirements or limits', isList: true },
  output_requirements: { label: 'Output requirements', placeholder: 'Sections or details to include', isList: true },
  output_format: { label: 'Output format', placeholder: 'Format, e.g. report or JSON' },
  platform: { label: 'Platform', placeholder: 'Web, mobile, or desktop' },
  location: { label: 'Location', placeholder: 'Relevant location', isList: true },
  other_requirements: { label: 'Other requirements', placeholder: 'Additional requirements', isList: true },
  image_subject: { label: 'Subject', placeholder: 'What should the image show?' },
  image_style: { label: 'Visual style', placeholder: 'e.g. watercolor, editorial, 3D' },
  image_composition: { label: 'Composition', placeholder: 'Framing, viewpoint, layout' },
  image_mood: { label: 'Mood and lighting', placeholder: 'Atmosphere, light, tone' },
  image_color_palette: { label: 'Color palette', placeholder: 'Preferred colors' },
  image_aspect_ratio: { label: 'Aspect ratio', placeholder: 'e.g. 16:9 or square' },
  research_topic: { label: 'Research topic', placeholder: 'Question or topic to investigate' },
  research_scope: { label: 'Scope', placeholder: 'Geography, population, or boundaries' },
  research_questions: { label: 'Research questions', placeholder: 'Questions to answer', isList: true },
  research_sources: { label: 'Sources', placeholder: 'Preferred source types', isList: true },
  research_time_period: { label: 'Time period', placeholder: 'Relevant dates or range' },
  writing_tone: { label: 'Tone', placeholder: 'e.g. friendly, formal, persuasive' },
  writing_length: { label: 'Length', placeholder: 'e.g. 500 words, one page' },
  writing_voice: { label: 'Voice or point of view', placeholder: 'e.g. first person, expert voice' },
  writing_call_to_action: { label: 'Call to action', placeholder: 'What should the reader do?' },
}

const SHARED_FIELDS = [
  { title: 'Prompt basics', keys: ['intent', 'task', 'goal', 'domain', 'target_audience'] },
]

const PURPOSE_FIELD_GROUPS = {
  app_development: [
    ...SHARED_FIELDS,
    { title: 'Product and build', keys: ['platform', 'features', 'constraints', 'technologies', 'programming_languages', 'frameworks', 'databases'] },
    { title: 'Deliverable', keys: ['output_requirements', 'output_format', 'location', 'other_requirements'] },
  ],
  image_generation: [
    ...SHARED_FIELDS,
    { title: 'Image direction', keys: ['image_subject', 'image_style', 'image_composition', 'image_mood', 'image_color_palette', 'image_aspect_ratio'] },
    { title: 'Deliverable', keys: ['output_format', 'constraints', 'other_requirements'] },
  ],
  research: [
    ...SHARED_FIELDS,
    { title: 'Research brief', keys: ['research_topic', 'research_scope', 'research_questions', 'research_sources', 'research_time_period'] },
    { title: 'Deliverable', keys: ['output_requirements', 'output_format', 'location', 'constraints', 'other_requirements'] },
  ],
  writing: [
    ...SHARED_FIELDS,
    { title: 'Writing direction', keys: ['writing_tone', 'writing_length', 'writing_voice', 'writing_call_to_action'] },
    { title: 'Deliverable', keys: ['output_requirements', 'output_format', 'constraints', 'other_requirements'] },
  ],
  general: [
    ...SHARED_FIELDS,
    { title: 'Requirements', keys: ['output_requirements', 'output_format', 'constraints', 'location', 'other_requirements'] },
  ],
}

const PURPOSE_LABELS = {
  app_development: 'Website / app development',
  image_generation: 'Image generation',
  research: 'Research',
  writing: 'Writing',
  general: 'General prompt',
}

function inferPromptPurpose(promptText = '') {
  const text = promptText.toLowerCase()
  if (/\b(website|web site|web app|mobile app|application|software|dashboard|api)\b/.test(text)) {
    return 'app_development'
  }
  if (/\b(research|investigate|study|survey|literature review|academic paper)\b/.test(text)) {
    return 'research'
  }
  if (/\b(image|picture|illustration|artwork|photo|poster|visual|render|draw)\b/.test(text)) {
    return 'image_generation'
  }
  if (/\b(write|email|essay|article|blog post|story|script|copywriting)\b/.test(text)) {
    return 'writing'
  }
  return 'general'
}

const QUICK_STARTS = [
  {
    title: 'Website concept',
    category: 'PRODUCT',
    prompt: 'Create a website for a neighborhood bakery that takes online orders.',
  },
  {
    title: 'Research brief',
    category: 'RESEARCH',
    prompt: 'Research the current state of renewable energy in India.',
  },
  {
    title: 'Launch email',
    category: 'WRITING',
    prompt: 'Write a launch email for our new project management app.',
  },
]

function App() {
  const [activePage, setActivePage] = useState('guide')
  const [purposeOverride, setPurposeOverride] = useState('')
  const [prompt, setPrompt] = useState('')
  const [result, setResult] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [state, setState] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [engineOnline, setEngineOnline] = useState(null)
  const [jsonDraft, setJsonDraft] = useState('')
  const [jsonError, setJsonError] = useState('')
  const [jsonGenerated, setJsonGenerated] = useState(false)
  const [jsonOpen, setJsonOpen] = useState(false)
  const [jsonExpanded, setJsonExpanded] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const [jsonCopied, setJsonCopied] = useState(false)
  const [enhancedCopied, setEnhancedCopied] = useState(false)

  useEffect(() => {
    let active = true

    getHealth()
      .then(() => {
        if (active) setEngineOnline(true)
      })
      .catch(() => {
        if (active) setEngineOnline(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!jsonExpanded) return undefined

    function handleEscape(event) {
      if (event.key === 'Escape') setJsonExpanded(false)
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [jsonExpanded])

  async function handleSubmit(event) {
    event.preventDefault()

    if (!prompt.trim()) {
      setResult(null)
      setErrorMessage('Enter a prompt before enhancing it.')
      setState('error')
      return
    }

    setState('loading')
    setPurposeOverride('')
    setErrorMessage('')
    setResult(null)
    setAnalysis(null)
    setJsonDraft('')
    setJsonError('')
    setJsonGenerated(false)
    setJsonOpen(false)
    setJsonExpanded(false)
    setCopyStatus('')
    setJsonCopied(false)
    setEnhancedCopied(false)

    let enhancementCompleted = false
    try {
      const enhancement = await enhancePrompt(prompt)
      enhancementCompleted = true
      setResult(enhancement)
      setState('analyzing')
      const analysisResponse = await analyzePrompt(enhancement.enhanced_prompt)
      setAnalysis(analysisResponse)
      setState('success')
      setEngineOnline(true)
    } catch (error) {
      setErrorMessage(
        enhancementCompleted
          ? `Prompt enhanced, but NLP analysis failed: ${error.message}`
          : error.message,
      )
      setState('error')
      if (error.status === 503 || error.status === 0) setEngineOnline(false)
    }
  }

  function handleQuickStart(value) {
    setPrompt(value)
    setPurposeOverride('')
    setState('idle')
    setErrorMessage('')
    setResult(null)
    setAnalysis(null)
    setJsonDraft('')
    setJsonError('')
    setJsonGenerated(false)
    setJsonOpen(false)
    setJsonExpanded(false)
    setCopyStatus('')
    setJsonCopied(false)
    setEnhancedCopied(false)
  }

  async function handleCopy(text, label) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus(`${label} copied`)
      if (label === 'JSON') setJsonCopied(true)
      if (label === 'Enhanced prompt') setEnhancedCopied(true)
    } catch {
      setCopyStatus('Clipboard access unavailable')
      if (label === 'JSON') setJsonCopied(false)
      if (label === 'Enhanced prompt') setEnhancedCopied(false)
    }
  }

  function handleAgentOpen(event) {
    if (jsonError || !jsonDraft.trim()) {
      event.preventDefault()
      return
    }

    void handleCopy(jsonDraft, 'JSON')
  }

  function handleJsonChange(value) {
    setJsonDraft(value)
    setCopyStatus('')
    setJsonCopied(false)

    try {
      const parsed = JSON.parse(value)
      if (
        !Array.isArray(parsed?.nlp?.entities) ||
        typeof parsed?.nlp?.key_values !== 'object' ||
        parsed.nlp.key_values === null
      ) {
        setJsonError('JSON must include NLP entities and key-value data.')
        return
      }
      setAnalysis(parsed)
      setJsonError('')
    } catch {
      setJsonError('Enter valid JSON to update the analysis.')
    }
  }

  function handleKeyValueChange(key, value) {
    const currentValues = analysis.nlp.key_values
    const nextValue = KEY_VALUE_FIELDS[key]?.isList
      ? value.split(',').map((item) => item.trim()).filter(Boolean)
      : value === ''
        ? null
        : value
    const nextAnalysis = {
      ...analysis,
      nlp: {
        ...analysis.nlp,
        key_values: {
          ...currentValues,
          [key]: nextValue,
        },
      },
    }

    setAnalysis(nextAnalysis)
    setJsonDraft('')
    setJsonError('')
    setJsonGenerated(false)
    setJsonOpen(false)
    setJsonExpanded(false)
    setCopyStatus('')
    setJsonCopied(false)
  }

  function handleGenerateJson() {
    const keyValues = Object.fromEntries(
      purposeGroups.flatMap((group) => group.keys).map((key) => [
        key,
        analysis.nlp.key_values[key] ?? (KEY_VALUE_FIELDS[key].isList ? [] : null),
      ]),
    )
    const generatedJson = {
      ...analysis,
      enhanced_prompt: result.enhanced_prompt,
      purpose: activePurpose,
      nlp: {
        ...analysis.nlp,
        key_values: keyValues,
      },
    }
    setJsonDraft(JSON.stringify(generatedJson, null, 2))
    setJsonError('')
    setJsonGenerated(true)
    setJsonOpen(true)
    setJsonExpanded(false)
    setCopyStatus('')
    setJsonCopied(false)
  }

  const statusLabel = engineOnline === null
    ? 'Checking local engine'
    : engineOnline
      ? 'AI Engine Connected'
      : 'AI Engine Offline'
  const activePurpose = purposeOverride || inferPromptPurpose(result?.original_prompt ?? prompt)
  const purposeGroups = PURPOSE_FIELD_GROUPS[activePurpose]

  function handlePurposeChange(value) {
    setPurposeOverride(value)
    setJsonDraft('')
    setJsonError('')
    setJsonGenerated(false)
    setJsonOpen(false)
    setJsonExpanded(false)
    setCopyStatus('')
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Prompt Enhancer home">
          <img className="brand-logo" src="/logo.svg" alt="" />
          <span className="brand-name">Prompt<span>Enhancer</span></span>
        </a>
        <p className="sidebar-label">YOUR WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Workspace navigation">
          <button
            className={`nav-link ${activePage === 'guide' ? 'is-active' : ''}`}
            type="button"
            aria-current={activePage === 'guide' ? 'page' : undefined}
            onClick={() => setActivePage('guide')}
          >
            <span className="nav-symbol" aria-hidden="true">ⓘ</span>
            <span>Get started</span>
          </button>
          <button
            className={`nav-link ${activePage === 'enhancer' ? 'is-active' : ''}`}
            type="button"
            aria-current={activePage === 'enhancer' ? 'page' : undefined}
            onClick={() => setActivePage('enhancer')}
          >
            <span className="nav-symbol" aria-hidden="true">✧</span>
            <span>Prompt enhancer</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card">
            <span className="privacy-mark" aria-hidden="true">◈</span>
            <strong>Private by design</strong>
            <p>Your prompts stay on your local setup.</p>
          </div>
          <span className="sidebar-footnote">LOCAL AI STUDIO <span>•</span> V1.0</span>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{activePage === 'guide' ? 'Get started' : 'Prompt enhancer'}</strong></div>
          <div
            className={`engine-status ${engineOnline === false ? 'is-offline' : ''}`}
            role="status"
            aria-live="polite"
          >
            <span className="status-dot" aria-hidden="true" />
            {statusLabel}
          </div>
        </header>

        {activePage === 'guide' ? (
          <section className="guide-page" aria-labelledby="guide-title">
            <div className="guide-intro">
              <p className="eyebrow"><span className="eyebrow-spark" aria-hidden="true">✦</span> YOUR LOCAL AI WORKSPACE</p>
              <h1 id="guide-title">A clearer prompt<br />starts with <span>your idea.</span></h1>
              <p className="guide-lede">
                Prompt Enhancer turns a rough request into a more specific prompt, then analyzes it
                so you can review the details before using it with your AI tools.
              </p>
              <button className="enhance-button guide-cta" type="button" onClick={() => setActivePage('enhancer')}>
                Start with a prompt <span aria-hidden="true">→</span>
              </button>
              <div className="guide-local-note">
                <span className="status-dot" aria-hidden="true" />
                <span>Designed to run with your local AI setup</span>
              </div>
            </div>

            <div className="guide-overview">
              <section className="guide-section" aria-labelledby="guide-flow-title">
                <div className="guide-section-heading">
                  <p className="rail-kicker">THE WORKFLOW</p>
                  <h2 id="guide-flow-title">From rough thought to ready-to-use prompt</h2>
                </div>
                <ol className="guide-steps">
                  <li><span>01</span><div><h3>Describe the idea</h3><p>Write naturally. Include your goal, audience, constraints, or preferred format if you know them.</p></div></li>
                  <li><span>02</span><div><h3>Enhance it locally</h3><p>Your request is sent to the configured local language model, which clarifies and structures it.</p></div></li>
                  <li><span>03</span><div><h3>Review the analysis</h3><p>Inspect the enhanced prompt, detected entities, and editable key-value fields. Copy or generate JSON when useful.</p></div></li>
                </ol>
              </section>

              <section className="guide-section guide-use-cases" aria-labelledby="guide-use-title">
                <div className="guide-section-heading">
                  <p className="rail-kicker">USE IT FOR</p>
                  <h2 id="guide-use-title">What can I use it for?</h2>
                </div>
                <div className="use-case-grid">
                  <article><span aria-hidden="true">⌘</span><h3>Apps &amp; websites</h3><p>Describe features, platforms, and technical preferences.</p></article>
                  <article><span aria-hidden="true">⌕</span><h3>Research</h3><p>Clarify a topic, scope, audience, and what the answer should cover.</p></article>
                  <article><span aria-hidden="true">✉</span><h3>Writing</h3><p>Shape briefs for emails, reports, lessons, and other content.</p></article>
                  <article><span aria-hidden="true">◷</span><h3>Plans &amp; ideas</h3><p>Turn goals and rough notes into more actionable requests.</p></article>
                </div>
              </section>
            </div>

            <section className="guide-section fields-section" aria-labelledby="guide-fields-title">
              <div className="guide-section-heading">
                <p className="rail-kicker">AFTER ENHANCEMENT</p>
                <h2 id="guide-fields-title">Fields in the analysis</h2>
                <p className="fields-intro">Fields are extracted from the enhanced prompt. They can be empty if the information isn’t stated or recognized, and editable values can be adjusted before generating JSON.</p>
              </div>
              <div className="field-groups">
                <article className="field-group">
                  <h3>Request basics</h3>
                  <dl>
                    <div><dt>Intent</dt><dd>The main action, such as build, write, or explain.</dd></div>
                    <div><dt>Task</dt><dd>The thing to create or accomplish.</dd></div>
                    <div><dt>Domain</dt><dd>The subject area, when recognized.</dd></div>
                    <div><dt>Goal</dt><dd>The outcome the request is aiming for.</dd></div>
                    <div><dt>Target audience</dt><dd>Who the result is intended for.</dd></div>
                  </dl>
                </article>
                <article className="field-group">
                  <h3>Build details</h3>
                  <dl>
                    <div><dt>Technologies</dt><dd>Named tools or technologies.</dd></div>
                    <div><dt>Programming languages</dt><dd>Languages requested for the task.</dd></div>
                    <div><dt>Frameworks &amp; databases</dt><dd>Recognized frameworks and data stores.</dd></div>
                    <div><dt>Features</dt><dd>Capabilities or functionality to include.</dd></div>
                    <div><dt>Constraints</dt><dd>Limits or conditions stated in the request.</dd></div>
                    <div><dt>Platform</dt><dd>Web, mobile, or desktop, when detected.</dd></div>
                  </dl>
                </article>
                <article className="field-group">
                  <h3>Output &amp; context</h3>
                  <dl>
                    <div><dt>Output requirements</dt><dd>Content or sections the answer should cover.</dd></div>
                    <div><dt>Output format</dt><dd>A requested format, such as a report or list.</dd></div>
                    <div><dt>Location</dt><dd>Places named in the prompt.</dd></div>
                    <div><dt>Other requirements</dt><dd>A reserved field that may be empty.</dd></div>
                  </dl>
                </article>
              </div>
            </section>

            <section className="guide-tip" aria-label="Prompt writing tip">
              <span className="guide-tip-icon" aria-hidden="true">✦</span>
              <div><strong>A useful starting point</strong><p>Say what you want, who it’s for, and any requirements that matter. You can refine the extracted fields after enhancement.</p></div>
            </section>
          </section>
        ) : (
        <div className="content-layout">
          <section className="workspace" aria-labelledby="page-title">
            <div className="workspace-heading">
              <p className="eyebrow"><span className="eyebrow-spark" aria-hidden="true">✦</span> PROMPT WORKSPACE</p>
              <h1 id="page-title">Transform your ideas<br />into <span>powerful prompts.</span></h1>
              <p className="heading-note">A little more clarity. A lot more possibility.</p>
            </div>

          <form className="prompt-form" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="prompt-input">Your prompt</label>
          <textarea
            id="prompt-input"
            value={prompt}
            disabled={state === 'loading' || state === 'analyzing'}
            onChange={(event) => {
              setPrompt(event.target.value)
              setPurposeOverride('')
              if (state !== 'idle') {
                setState('idle')
                setErrorMessage('')
                setResult(null)
              }
            }}
            placeholder="What would you like to create?"
            rows={6}
            aria-invalid={state === 'error' && !prompt.trim()}
            aria-describedby="prompt-meta"
          />
          <div className="form-footer">
            <span id="prompt-meta" className="character-count">
              {prompt.length.toLocaleString()} characters
            </span>
            <button
              className="enhance-button"
              type="submit"
              disabled={state === 'loading' || state === 'analyzing'}
            >
              {(state === 'loading' || state === 'analyzing') && (
                <span className="spinner" aria-hidden="true" />
              )}
              {state === 'loading'
                ? 'Enhancing'
                : state === 'analyzing'
                  ? 'Analyzing'
                  : 'Enhance prompt'}
              {state !== 'loading' && state !== 'analyzing' && (
                <span aria-hidden="true">&gt;</span>
              )}
            </button>
          </div>
          </form>

          {state === 'error' && (
          <p className="feedback error-message" role="alert">{errorMessage}</p>
          )}

          {(state === 'loading' || state === 'analyzing') && (
          <p className="feedback loading-message" role="status" aria-live="polite">
            {state === 'loading'
              ? 'Enhancing your prompt locally...'
              : 'Analyzing the enhanced prompt...'}
          </p>
          )}

          {result && (
          <section className="results" aria-labelledby="results-title" aria-live="polite">
            <div className="results-heading">
              <div>
                <p className="eyebrow">READY TO USE</p>
                <h2 id="results-title">Your enhanced prompt</h2>
              </div>
              <span className="result-check" aria-hidden="true">OK</span>
            </div>
            <div className="result-columns">
              <article className="result-panel original-panel">
                <h3>Original prompt</h3>
                <p>{result.original_prompt}</p>
              </article>
              <article className="result-panel enhanced-panel">
                <div className="result-panel-heading">
                  <h3>Enhanced prompt</h3>
                  <button
                    className={`copy-button ${enhancedCopied ? 'is-copied' : ''}`}
                    type="button"
                    onClick={() => handleCopy(result.enhanced_prompt, 'Enhanced prompt')}
                  >
                    {enhancedCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p>{result.enhanced_prompt}</p>
              </article>
            </div>
            {analysis && (
              <>
                <section className="analysis-section" aria-labelledby="entities-title">
                  <div className="analysis-section-heading">
                    <h3 id="entities-title">Detected entities</h3>
                    <span>{analysis.nlp.entities.length}</span>
                  </div>
                  {analysis.nlp.entities.length > 0 ? (
                    <ul className="entity-list">
                      {analysis.nlp.entities.map((entity, index) => (
                        <li className="entity-item" key={`${entity.label}-${entity.text}-${index}`}>
                          <span className="entity-text">{entity.text}</span>
                          <span className="entity-label">{entity.label.replaceAll('_', ' ')}</span>
                          <span className="entity-normalized">{entity.normalized}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="empty-analysis">No entities detected.</p>
                  )}
                </section>

                <section className="analysis-section" aria-labelledby="key-values-title">
                  <div className="analysis-section-heading">
                    <div className="key-values-title-group">
                      <h3 id="key-values-title">Key-value information</h3>
                      <span className="purpose-badge">{PURPOSE_LABELS[activePurpose]}</span>
                    </div>
                    <button
                      className="copy-button"
                      type="button"
                      onClick={handleGenerateJson}
                    >
                      Generate JSON
                    </button>
                  </div>
                  <label className="purpose-picker">
                    <span>Prompt purpose</span>
                    <select value={activePurpose} onChange={(event) => handlePurposeChange(event.target.value)}>
                      {Object.entries(PURPOSE_LABELS).map(([value, label]) => (
                        <option value={value} key={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                  <div className="purpose-field-groups">
                    {purposeGroups.map((group) => (
                      <section className="purpose-field-group" key={group.title}>
                        <h4>{group.title}</h4>
                        <dl className="key-value-grid">
                          {group.keys.map((key) => {
                            const field = KEY_VALUE_FIELDS[key]
                            const value = analysis.nlp.key_values[key]
                            return (
                              <div className="key-value-item" key={key}>
                                <dt>{field.label}</dt>
                                <dd>
                                  <input
                                    className="key-value-input"
                                    type="text"
                                    aria-label={`Edit ${field.label}`}
                                    value={Array.isArray(value) ? value.join(', ') : value ?? ''}
                                    placeholder={field.placeholder}
                                    onChange={(event) => handleKeyValueChange(key, event.target.value)}
                                  />
                                </dd>
                              </div>
                            )
                          })}
                        </dl>
                      </section>
                    ))}
                  </div>
                </section>

                {jsonGenerated && (
                <details
                  className="raw-json"
                  open={jsonOpen}
                  onToggle={(event) => setJsonOpen(event.currentTarget.open)}
                >
                  <summary>Generated JSON</summary>
                  <div className="json-editor-toolbar">
                    <span>Editable JSON</span>
                    <div className="json-toolbar-actions">
                      <button
                        className="copy-button"
                        type="button"
                        onClick={() => setJsonExpanded(true)}
                        aria-label="Open JSON in full view"
                      >
                        ⛶ Full view
                      </button>
                      <button
                        className={`copy-button ${jsonCopied ? 'is-copied' : ''}`}
                        type="button"
                        onClick={() => handleCopy(jsonDraft, 'JSON')}
                      >
                        {jsonCopied ? 'Copied' : 'Copy JSON'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    className="json-editor"
                    aria-label="Editable analysis JSON"
                    aria-invalid={Boolean(jsonError)}
                    value={jsonDraft}
                    onChange={(event) => handleJsonChange(event.target.value)}
                    spellCheck="false"
                  />
                  {jsonError && <p className="json-error" role="alert">{jsonError}</p>}
                  <p className="copy-status" role="status" aria-live="polite">{copyStatus}</p>
                  <nav className="agent-links" aria-label="Open generated JSON in an AI tool">
                    <a
                      className={`agent-link agent-link-chatgpt ${jsonError ? 'is-disabled' : ''}`}
                      href={`https://chatgpt.com/?q=${encodeURIComponent(jsonDraft)}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-disabled={Boolean(jsonError)}
                      onClick={handleAgentOpen}
                    >
                      <span className="agent-icon" aria-hidden="true">✳</span>
                      <span>ChatGPT</span>
                    </a>
                    <a
                      className={`agent-link agent-link-gemini ${jsonError ? 'is-disabled' : ''}`}
                      href={`https://gemini.google.com/app?prompt=${encodeURIComponent(jsonDraft)}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-disabled={Boolean(jsonError)}
                      onClick={handleAgentOpen}
                    >
                      <span className="agent-icon" aria-hidden="true">✦</span>
                      <span>Gemini</span>
                    </a>
                    <a
                      className={`agent-link agent-link-claude ${jsonError ? 'is-disabled' : ''}`}
                      href={`https://claude.ai/code?prompt=${encodeURIComponent(jsonDraft)}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-disabled={Boolean(jsonError)}
                      onClick={handleAgentOpen}
                    >
                      <span className="agent-icon" aria-hidden="true">&lt;&gt;</span>
                      <span>Claude Code</span>
                    </a>
                  </nav>
                </details>
                )}
                {jsonExpanded && (
                  <div
                    className="json-modal-backdrop"
                    onClick={() => setJsonExpanded(false)}
                  >
                    <section
                      className="json-modal"
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="json-modal-title"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="json-modal-heading">
                        <div>
                          <h2 id="json-modal-title">Generated JSON</h2>
                          <p>Edit the JSON directly. Changes stay synchronized with the analysis.</p>
                        </div>
                        <button
                          className="json-modal-close"
                          type="button"
                          onClick={() => setJsonExpanded(false)}
                        >
                          Close
                        </button>
                      </div>
                      <textarea
                        className="json-editor json-editor-expanded"
                        aria-label="Editable analysis JSON in full view"
                        aria-invalid={Boolean(jsonError)}
                        value={jsonDraft}
                        onChange={(event) => handleJsonChange(event.target.value)}
                        spellCheck="false"
                        autoFocus
                      />
                      <div className="json-modal-footer">
                        <div aria-live="polite">
                          {jsonError && <p className="json-error" role="alert">{jsonError}</p>}
                          <p className="copy-status" role="status">{copyStatus}</p>
                        </div>
                        <button
                          className={`copy-button ${jsonCopied ? 'is-copied' : ''}`}
                          type="button"
                          onClick={() => handleCopy(jsonDraft, 'JSON')}
                        >
                          {jsonCopied ? 'Copied' : 'Copy JSON'}
                        </button>
                      </div>
                    </section>
                  </div>
                )}
              </>
            )}
          </section>
          )}
          </section>

          <aside className="right-rail" aria-label="Prompt starters and workflow">
            <section className="rail-section quick-start-section">
              <div className="rail-heading">
                <div>
                  <p className="rail-kicker">GET MOVING</p>
                  <h2>Quick starts</h2>
                </div>
                <span className="rail-heading-icon" aria-hidden="true">✧</span>
              </div>
              <p className="rail-description">Pick an idea to shape into a stronger prompt.</p>
              <div className="quick-start-list">
                {QUICK_STARTS.map((item, index) => (
                  <button
                    className="quick-start"
                    key={item.title}
                    type="button"
                    onClick={() => handleQuickStart(item.prompt)}
                  >
                    <span className={`quick-start-icon quick-start-icon-${index + 1}`} aria-hidden="true">
                      {['⌘', '⌕', '✉'][index]}
                    </span>
                    <span className="quick-start-copy">
                      <span className="quick-start-category">{item.category}</span>
                      <strong>{item.title}</strong>
                    </span>
                    <span className="quick-start-arrow" aria-hidden="true">›</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="rail-section workflow-section">
              <p className="rail-kicker">HOW IT WORKS</p>
              <h2>From idea to output</h2>
              <ol className="workflow-list">
                <li><span>01</span><div><strong>Write it out</strong><small>Start with a rough idea</small></div></li>
                <li><span>02</span><div><strong>Enhance locally</strong><small>Make the request clearer</small></div></li>
                <li><span>03</span><div><strong>Review the details</strong><small>Edit detected information</small></div></li>
              </ol>
            </section>

            <div className="rail-model-status">
              <span className="model-status-icon" aria-hidden="true">✦</span>
              <div>
                <strong>{engineOnline ? 'Local AI connected' : 'Local AI status'}</strong>
                <span>
                  {engineOnline === null
                    ? 'Checking local engine'
                    : engineOnline
                      ? 'Ready for your next prompt'
                      : 'Start the local engine to continue'}
                </span>
              </div>
              <span className={`model-status-dot ${engineOnline === false ? 'is-offline' : ''}`} aria-hidden="true" />
            </div>
          </aside>
        </div>
        )}

        <footer className="page-footer">
          <span>Runs on your local AI setup</span>
          <span className="footer-separator" aria-hidden="true">•</span>
          <span>Qwen3 / llama.cpp</span>
        </footer>
      </div>
    </main>
  )
}

export default App