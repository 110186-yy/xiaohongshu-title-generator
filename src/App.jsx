import { useRef, useState } from 'react';

const defaultForm = {
  topic: '通勤穿搭',
  audience: '上班族',
  scene: '秋冬通勤',
  keywords: '显瘦、舒服、好搭配',
};

const titleStyles = [
  {
    type: '痛点型',
    patterns: [
      ({ angle }) => `${angle}总差点意思？问题可能在细节`,
      ({ audience, topic }) => `${audience}做${topic}，这几个思路更稳`,
      ({ angle, keyword }) => `${angle}不出效果？先看${keyword}这一点`,
      ({ topic }) => `${topic}没思路，普通人这样改也稳`,
    ],
  },
  {
    type: '避坑型',
    patterns: [
      ({ angle }) => `${angle}这几个坑别踩，真的很常见`,
      ({ topic, keyword }) => `${topic}别照搬，${keyword}这步最容易翻车`,
      ({ audience, topic }) => `${audience}做${topic}前，先看完这些坑`,
      ({ angle }) => `后悔没早点知道的${angle}避坑细节`,
    ],
  },
  {
    type: '种草型',
    patterns: [
      ({ angle }) => `${angle}真的被问爆了，日常很实用`,
      ({ topic, keyword }) => `${topic}这样做，${keyword}这个细节很加分`,
      ({ audience, angle }) => `${audience}可以直接抄的${angle}思路`,
      ({ angle }) => `最近常用的${angle}，简单但很稳`,
    ],
  },
  {
    type: '反差型',
    patterns: [
      ({ topic, keyword }) => `以为${keyword}没用，做${topic}后才懂差别`,
      ({ angle }) => `本来没期待${angle}，结果比想象稳`,
      ({ audience, topic }) => `${audience}试过才懂，${topic}真不用复杂`,
      ({ angle }) => `${angle}不是越贵越好看，重点在细节`,
    ],
  },
  {
    type: '清单型',
    patterns: [
      ({ angle }) => `一篇讲清楚${angle}的实用思路`,
      ({ audience, topic }) => `${audience}收藏，这份${topic}清单很省心`,
      ({ topic, keyword }) => `${topic}新手直接照做，先抓住${keyword}`,
      ({ angle }) => `${angle}照做清单，省心又不费力`,
    ],
  },
];

const maxAttempts = 16;
const shortTitleSuffixes = ['，新手可参考', '，普通人能抄', '，照着做更稳'];

function normalize(value, fallback) {
  return value.trim() || fallback;
}

function pickByRun(items, runId, styleIndex, offset = 0) {
  return items[(runId + styleIndex * 2 + offset) % items.length];
}

function splitKeywords(value) {
  const items = value
    .split(/[，,、\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  return items.length > 0 ? items : ['真实体验'];
}

function mergeSceneTopic(scene, topic) {
  if (!scene) return topic;
  if (!topic) return scene;
  if (topic.includes(scene)) return topic;
  if (scene.includes(topic)) return scene;

  const max = Math.min(scene.length, topic.length);
  for (let size = max; size > 0; size -= 1) {
    if (scene.slice(-size) === topic.slice(0, size)) {
      return `${scene}${topic.slice(size)}`;
    }
  }

  return `${scene}${topic}`;
}

function removeRepeatedWords(title, words) {
  return words.reduce((current, word) => {
    if (!word || word.length < 2) return current;
    return current.replaceAll(`${word}${word}`, word);
  }, title);
}

function normalizeTitle(title, words) {
  return removeRepeatedWords(title, words)
    .replaceAll('，，', '，')
    .replaceAll('？？', '？')
    .replaceAll('。。', '。')
    .replaceAll('通勤通勤', '通勤')
    .replaceAll('穿搭穿搭', '穿搭')
    .replaceAll('护肤护肤', '护肤')
    .trim();
}

function padShortTitle(title, runId, styleIndex) {
  if (getTitleLength(title) >= 16) return title;
  return `${title}${pickByRun(shortTitleSuffixes, runId, styleIndex)}`;
}

function getTitleLength(title) {
  return title.replace(/[，。？！、：\s]/g, '').length;
}

function isGoodLength(title) {
  const length = getTitleLength(title);
  return length >= 16 && length <= 28;
}

function createTitle(style, form, styleIndex, runId, usedTitles) {
  const topic = normalize(form.topic, '你的选题');
  const audience = normalize(form.audience, '目标人群');
  const scene = normalize(form.scene, '内容场景');
  const keywords = splitKeywords(form.keywords);
  const angle = mergeSceneTopic(scene, topic);
  const words = [topic, audience, scene, angle, ...keywords];

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const pattern = pickByRun(style.patterns, runId, styleIndex, attempt);
    const keyword = pickByRun(keywords, runId, styleIndex, attempt + 1);
    const text = padShortTitle(
      normalizeTitle(pattern({ topic, audience, scene, keyword, angle }), words),
      runId + attempt,
      styleIndex,
    );

    if (!usedTitles.has(text) && (isGoodLength(text) || attempt === maxAttempts - 1)) {
      usedTitles.add(text);
      return {
        style: style.type,
        text,
      };
    }
  }

  return {
    style: style.type,
    text: `${angle}新手直接照做`,
  };
}

function generateTitles(form, runId = 0) {
  const usedTitles = new Set();
  return titleStyles.map((style, index) => createTitle(style, form, index, runId, usedTitles));
}

export default function App() {
  const [form, setForm] = useState(defaultForm);
  const [titles, setTitles] = useState([]);
  const [copiedTitle, setCopiedTitle] = useState('');
  const generationRef = useRef(0);
  const hasTitles = titles.length > 0;

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function refreshTitles() {
    generationRef.current += 1;
    setTitles(generateTitles(form, generationRef.current));
    setCopiedTitle('');
  }

  async function copyTitle(title) {
    const markCopied = () => {
      setCopiedTitle(title);
      window.setTimeout(() => setCopiedTitle(''), 1400);
    };

    try {
      await navigator.clipboard.writeText(title);
      markCopied();
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = title;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();

      try {
        document.execCommand('copy');
        markCopied();
      } finally {
        document.body.removeChild(textarea);
      }
    }
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <div className="intro">
          <p className="eyebrow">标题灵感工具</p>
          <h1>小红书标题生成器</h1>
          <p>输入选题、人群、场景和卖点，快速生成 5 条可改写的小红书标题灵感。</p>
        </div>

        <form
          className="generator"
          onSubmit={(event) => {
            event.preventDefault();
            refreshTitles();
          }}
        >
          <label>
            选题
            <input
              value={form.topic}
              onChange={(event) => updateField('topic', event.target.value)}
              placeholder="例如：护肤空瓶、露营装备、减脂早餐"
            />
          </label>

          <label>
            目标人群
            <input
              value={form.audience}
              onChange={(event) => updateField('audience', event.target.value)}
              placeholder="例如：学生党、上班族、小个子女生"
            />
          </label>

          <label>
            内容场景
            <input
              value={form.scene}
              onChange={(event) => updateField('scene', event.target.value)}
              placeholder="例如：通勤、约会、开学、护肤、探店"
            />
          </label>

          <label>
            关键词 / 卖点
            <textarea
              value={form.keywords}
              onChange={(event) => updateField('keywords', event.target.value)}
              placeholder="例如：平价、懒人、真实体验、显瘦"
              rows="4"
            />
          </label>

          <button className="primary-action" type="submit">
            生成标题
          </button>
        </form>

        <section className="results" aria-label="生成结果">
          <div className="results-heading">
            <div>
              <h2>标题候选</h2>
              <span>{hasTitles ? `${titles.length} 条` : '未生成'}</span>
            </div>
            <button
              className="secondary-action"
              type="button"
              onClick={refreshTitles}
              disabled={!hasTitles}
            >
              重新生成
            </button>
          </div>

          <p className="copy-status" aria-live="polite">
            {copiedTitle ? '已复制到剪贴板' : ' '}
          </p>

          {hasTitles ? (
            <div className="title-list">
              {titles.map((title, index) => (
                <article className="title-card" key={`${title.style}-${title.text}-${index}`}>
                  <div className="title-content">
                    <span>{title.style}</span>
                    <p>{title.text}</p>
                  </div>
                  <button type="button" onClick={() => copyTitle(title.text)}>
                    {copiedTitle === title.text ? '已复制' : '复制'}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">填写左侧信息后，点击生成标题。</div>
          )}
        </section>

        <p className="footer-note">
          当前为本地模板生成版本，适合选题测试和发布前改稿；后续可接入 AI
          生成更高质量标题。
        </p>
      </section>
    </main>
  );
}
