import { useEffect, useMemo } from 'react';
import { Markdown, SampleLabel, ArticleLinks } from './ContentView.jsx';
import AsyncImage from './AsyncImage.jsx';
import { assetUrl } from '../content/content.js';
import './inner-pages.css';

function sectionsOf(body = '') {
  const sections = [];
  const matches = [...body.matchAll(/^##\s+(.+)\s*$/gm)];
  const lead = body.slice(0, matches[0]?.index ?? body.length).trim();
  matches.forEach((match, index) => sections.push({ title: match[1].trim(), body: body.slice(match.index + match[0].length, matches[index + 1]?.index ?? body.length).trim() }));
  return { lead, sections };
}
const settingsOf = site => site?.site || site || {};
const pictureList = value => (Array.isArray(value) ? value : String(value || '').split('|')).map(item => typeof item === 'string' ? item.trim() : item?.src).filter(Boolean);

function PageFooter({ site }) {
  const settings = settingsOf(site);
  return <footer className="system-footer"><span>{settings.title || 'PORTFOLIO.OS'}</span><span>{settings.footer || 'To be filled in'}</span><span>EST. {settings.year || 2026}</span></footer>;
}

export function PlayPage({ articles = [], site, navigate }) {
  const settings = settingsOf(site);
  const works = articles.filter(article => !['game', 'games', 'game-library'].includes(article.kind));
  const games = useMemo(() => {
    const titles = [];
    articles.forEach(article => {
      if (['game', 'games', 'game-library'].includes(article.kind)) { titles.push(article.title); return; }
      const section = sectionsOf(article.body).sections.find(part => /游戏|GAME\s*(LIBRARY|SHELF)/i.test(part.title));
      if (section) section.body.split('\n').forEach(line => { const match = line.match(/^\s*[-*+]\s+(.+)/); if (match) titles.push(match[1]); });
    });
    return titles.length ? titles : ['To be filled in'];
  }, [articles]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, []);
  return <div className="inner-page play-page"><main className="crt-shell"><section className="crt-screen play-screen">
    <header className="system-bar"><button className="system-camera" type="button" onClick={() => navigate('/')} aria-label="返回桌面"><span className="camera-lens" /></button><p>{settings.title || 'PORTFOLIO.OS'} <span className="system-cn">/ PLAY.EXE</span></p><span className="system-state">READY</span></header>
    <nav className="menu-bar" aria-label="PLAY 页面导航"><button type="button" onClick={() => navigate('/')}>← DESKTOP 桌面</button><button type="button" onClick={() => navigate('/footprints')}>FOOTPRINTS 摄影地图</button><span className="menu-end">INTERACTIVE / PLAY</span></nav>
    <div className="play-workspace">
      <header className="play-heading"><img className="play-heading-icon" src={assetUrl('/assets/icons/play.svg')} alt="" /><div><p>INTERACTIVE / PLAY</p><h1>{site?.sections?.find(section => section.id === 'play')?.headline || '可玩的网页，爱玩的游戏。'}</h1></div></header>
      <div className="play-layout">
        <section className="play-panel"><div className="play-bar">01 / VIBE CODING <span aria-hidden="true">■ ■ ■</span></div><div className="play-body">
          <h2>互动网页</h2><p>To be filled in</p>
          {works.length ? works.map(article => {
            const { lead, sections } = sectionsOf(article.body);
            const instructions = sections.filter(section => !/游戏|GAME\s*(LIBRARY|SHELF)/i.test(section.title));
            return <article className="play-feature" key={article.id}><span className="feature-icon" aria-hidden="true">{article.glyph || '↗'}</span><div><h3>{article.title}</h3><SampleLabel article={article} /><p>{article.summary || 'To be filled in'}</p>
              <Markdown>{[lead, ...instructions.map(section => `### ${section.title}\n\n${section.body}`)].filter(Boolean).join('\n\n')}</Markdown>
              {article.url || article.source || article.attachment ? <ArticleLinks article={article} /> : <button className="pending-link" type="button" disabled>打开作品 ↗ · 待添加链接</button>}
            </div></article>;
          }) : <article className="play-feature"><span className="feature-icon" aria-hidden="true">↗</span><div><h3>To be filled in</h3><p>在 PLAY 内容目录添加文章后，这里会自动收录。</p><button className="pending-link" type="button" disabled>打开作品 ↗ · 待添加链接</button></div></article>}
          <p className="play-note">更多作品会随着内容文件自动加入。</p>
        </div></section>
        <section className="play-panel"><div className="play-bar">02 / GAME LIBRARY <span aria-hidden="true">■ ■ ■</span></div><div className="play-body">
          <h2>游戏书架</h2><p>To be filled in</p>{articles.every(article => article.sample) && <p className="sample-label">Sample content, to be replaced / 示例内容，待替换</p>}
          <ul className="play-games">{games.map((game, index) => <li key={`${index}-${game}`}>{game}</li>)}</ul>
        </div></section>
      </div>
    </div><PageFooter site={site} />
  </section></main></div>;
}

function SectionHeading({ kicker, children }) {
  return <div className="section-title-row"><p className="section-kicker">{kicker}</p><h2>{children}</h2></div>;
}

function MetricPlaceholders({ article, outcome = false }) {
  const count = outcome ? 4 : 3;
  const supplied = Array.from({ length: count }, (_, index) => article[`metric${index + 1}`]).some(Boolean);
  if (!article.sample && !supplied) return null;
  return <div className={outcome ? 'outcome-viz' : 'chart-grid'} aria-label="指标展示区域">
    {Array.from({ length: count }, (_, index) => <article className="metric-placeholder" key={index}>
      <strong>{article[`metric${index + 1}`] || 'To be filled in'}</strong><span>{article[`metric${index + 1}Label`] || '指标名称待填写'}</span><i className="metric-track" aria-hidden="true" />
    </article>)}
    {article.sample && <p className="chart-placeholder-note">LAYOUT PLACEHOLDER / 图表占位，不表示数据。</p>}
  </div>;
}

function MediaPlaceholder({ src, alt, className = '' }) {
  return <div className={`project-media ${className}`}><AsyncImage src={src || ''} alt={alt} /></div>;
}

export function ProjectPage({ article, site, navigate }) {
  const settings = settingsOf(site);
  const content = useMemo(() => sectionsOf(article?.body), [article?.body]);
  const method = article?.layout === 'method';
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [article?.id]);
  if (!article) return <main className="inner-page project-page"><div className="missing-project"><h1>项目暂未找到</h1><p>此项目可能尚未发布或已移除。</p><button type="button" onClick={() => navigate('/projects')}>← 返回项目目录</button></div></main>;

  const consumed = new Set();
  const part = pattern => {
    const section = content.sections.find(section => pattern.test(section.title));
    if (section) consumed.add(section);
    return section?.body || 'To be filled in';
  };
  const situation = part(/^(Situation|S\s*\/)|背景|情境|现状/i);
  const task = part(/^(Task|T\s*\/)|任务|目标/i);
  const action = part(/^(Action|A\s*\/)|行动|执行|方案|实现/i);
  const result = part(/^(Result|R\s*\/)|结果|成果|证据/i);
  const innovation = part(/Innovation|创新|复盘|反思/i);
  const artifacts = part(/Artifacts|作品|附件|资料|交付/i);
  const solution = method ? part(/Method|Solution|方法|算法/i) : '';
  const extension = method ? part(/Extension|扩展/i) : '';
  const poster = method ? part(/Poster|海报|证明/i) : '';
  const extra = content.sections.filter(section => !consumed.has(section));
  const pictures = pictureList(article.methodImages);
  const evidence = pictureList(article.evidenceImages);
  const jumpTo = id => document.getElementById(`project-${id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });

  return <main className={`inner-page project-page creator-site project-detail-page ${method ? 'nus-detail-page' : ''}`}>
    <section className={`detail-hero ${method ? 'nus-hero' : ''}`}>
      <nav className="hero-nav" aria-label="项目详情导航"><button type="button" onClick={() => navigate('/projects')}>← Back / 项目目录</button>
        {(method ? [['method', 'Method'], ['extension', 'Extension'], ['poster', 'Poster']] : [['star', 'STAR'], ['innovation', 'Innovation'], ['artifacts', 'Artifacts']]).map(([id, label]) => <button type="button" key={id} onClick={() => jumpTo(id)}>{label}</button>)}
        <button type="button" onClick={() => navigate('/')}>DESKTOP ↗</button>
      </nav>
      <div className={`detail-hero-grid ${method ? 'nus-hero-grid' : 'edge-hero-grid'}`}><div><p className="section-kicker">Project detail / {article.period || 'To be filled in'}</p><h1 className="hero-heading">{article.title}</h1><SampleLabel article={article} /><p className="detail-lead">{article.summary || 'To be filled in'}</p>{content.lead && <Markdown>{content.lead}</Markdown>}</div><MediaPlaceholder src={article.cover || article.image} alt={`${article.title} · 项目封面待上传`} className="detail-device-image" /></div>
    </section>

    {method ? <>
      <section className="detail-section"><SectionHeading kicker="Background">项目背景</SectionHeading><div className="nus-problem-grid"><article><span>01</span><h3>业务背景</h3><Markdown>{situation}</Markdown></article><article><span>02</span><h3>任务与目标</h3><Markdown>{task}</Markdown></article><article><span>03</span><h3>方案与建模</h3><Markdown>{action}</Markdown></article></div></section>
      <section className="detail-section" id="project-method"><SectionHeading kicker="Solution">Method / 方法</SectionHeading><div className="nus-method-layout"><div className="nus-flow"><article><strong>01</strong><Markdown>{solution}</Markdown></article></div><div className="nus-method-visuals">{pictures.length ? pictures.map((src, index) => <MediaPlaceholder src={src} alt={`方法图 ${index + 1}`} key={src} />) : <><MediaPlaceholder alt="方法过程图待上传" /><MediaPlaceholder alt="结果图待上传" /></>}</div></div></section>
      <section className="detail-section"><SectionHeading kicker="Outcome">结果与证据</SectionHeading><div className="nus-result-panel"><MetricPlaceholders article={article} /><div className="nus-award-callout"><Markdown>{result}</Markdown></div></div></section>
      <section className="detail-section" id="project-extension"><SectionHeading kicker="Extension">Extension / 扩展</SectionHeading><div className="nus-extension-split"><article><Markdown>{extension}</Markdown></article><article><Markdown>{innovation}</Markdown></article></div></section>
      <section className="detail-section" id="project-poster"><SectionHeading kicker="Poster & Evidence">项目海报与证明</SectionHeading><div className="nus-poster-award"><figure className="nus-poster-frame"><MediaPlaceholder src={article.poster} alt="项目海报待上传" /><figcaption><Markdown>{poster}</Markdown></figcaption></figure><div className="nus-award-stack">{evidence.length ? evidence.map((src, index) => <MediaPlaceholder src={src} alt={`证明材料 ${index + 1}`} key={src} />) : <MediaPlaceholder alt="证明材料待上传" />}<Markdown>{artifacts}</Markdown><ArticleLinks article={article} /></div></div></section>
    </> : <>
      <section className="detail-section" id="project-star"><SectionHeading kicker="STAR Method">STAR</SectionHeading><div className="star-timeline">
        {[['S', 'Situation / 项目背景', situation], ['T', 'Task / 任务与目标', task], ['A', 'Action / 采取的行动', action], ['R', 'Result / 结果与证据', result]].map(([letter, title, body]) => <article className="timeline-item" key={letter}><div className="timeline-marker">{letter}</div><div className="timeline-card"><h3>{title}</h3><Markdown>{body}</Markdown>
          {letter === 'S' && <><MetricPlaceholders article={article} />{article.competitorImage && <MediaPlaceholder src={article.competitorImage} alt="背景分析图" />}</>}
          {letter === 'T' && article.wireframe && <MediaPlaceholder src={article.wireframe} alt="方案原型图" />}
          {letter === 'R' && <MetricPlaceholders article={article} outcome />}
        </div></article>)}
      </div></section>
      <section className="detail-section" id="project-innovation"><SectionHeading kicker="Pain Point / Innovation">Innovation</SectionHeading><div className="innovation-layout"><div className="innovation-copy"><Markdown>{innovation}</Markdown></div><div className="patent-stack">{evidence.length ? evidence.map((src, index) => <MediaPlaceholder src={src} alt={`证据图片 ${index + 1}`} key={src} />) : <MediaPlaceholder alt="项目证据图片待上传" />}</div></div></section>
      <section className="detail-section" id="project-artifacts"><SectionHeading kicker="Artifacts / Evidence">Artifacts</SectionHeading><Markdown>{artifacts}</Markdown><div className="artifact-link-grid"><ArticleLinks article={article} />{!article.attachment && <button type="button" disabled>下载项目资料 ↓ · 待上传附件</button>}</div></section>
    </>}
    {extra.length > 0 && <section className="detail-section additional-project-content"><SectionHeading kicker="More / Notes">补充内容</SectionHeading><Markdown>{extra.map(section => `## ${section.title}\n\n${section.body}`).join('\n\n')}</Markdown></section>}
    <footer className="project-footer"><span>{settings.title || 'PORTFOLIO.OS'}</span><button type="button" onClick={() => navigate('/projects')}>← 项目目录</button><button type="button" onClick={() => navigate('/')}>DESKTOP 桌面 ↗</button></footer>
  </main>;
}
