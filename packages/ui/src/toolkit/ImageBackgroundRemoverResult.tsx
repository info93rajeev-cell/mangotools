import type { ResolvedPreset } from '@mangotools/schemas';
import { InlineAlert } from '../primitives/feedback.tsx';
import styles from './imageBackgroundRemover.module.css';
import { resolveImageErrorMessage } from './imageErrorPresentation.ts';
import { formatImageBytes } from './imageSizeFormat.ts';
import { fs } from './phoneFontSize.ts';
import type { UseImageBackgroundRemoverReturn } from './useImageBackgroundRemover.ts';

export interface ImageBackgroundRemoverResultProps {
  idPrefix: string;
  preset: ResolvedPreset;
  bgRemover: UseImageBackgroundRemoverReturn;
}

function ResultCockpit({ bgRemover }: { bgRemover: UseImageBackgroundRemoverReturn }) {
  if (!bgRemover.result) return null;
  const res = bgRemover.result;
  const unclear = res.warnings.find((w) => w.code === 'NO_CLEAR_FOREGROUND');
  const nothingLeft = unclear?.details?.empty === true;

  return (
    <div class={styles.previewCockpitCard} data-bg-result="">
      <div data-primary-result="" class="visually-hidden">
        <output>{`${bgRemover.file?.name.replace(/\.[^.]+$/, '') ?? 'sample'}-no-bg.${res.outputFormat}`}</output>
      </div>
      {unclear ? (
        <InlineAlert tone="warning" role="alert">
          {nothingLeft
            ? 'No clear subject was found, so there is nothing to download.'
            : 'Almost the whole photo was kept, because no clear background was found.'}{' '}
          Try another photo, or mark the subject yourself in Advanced Pen Selection.
        </InlineAlert>
      ) : (
        <div class={styles.statusBanner} role="status">
          <span>✓</span>
          <span>Background Removed</span>
        </div>
      )}

      <div class={styles.previewThumbContainer}>
        <img
          src={bgRemover.resultUrl ?? bgRemover.imageSrc ?? ''}
          alt="Transparent cutout preview"
          class={styles.previewThumb}
        />
      </div>

      <table class={styles.metricsTable} aria-label="Output Cutout Specifications">
        <tbody>
          <tr>
            <td class={styles.metricKey}>Output Format</td>
            <td class={styles.metricVal}>{res.outputFormat.toUpperCase()}</td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Dimensions</td>
            <td class={styles.metricVal}>
              {res.outputWidth} × {res.outputHeight} px
            </td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Original Size</td>
            <td class={styles.metricVal}>{formatImageBytes(res.originalFileSize)}</td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Cutout Size</td>
            <td class={styles.metricVal} style={{ fontWeight: 'var(--weight-bold)' }}>
              {formatImageBytes(res.outputFileSize)}
            </td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Tolerance</td>
            <td class={styles.metricVal}>{res.tolerance}%</td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Edge Feather</td>
            <td class={styles.metricVal}>{res.feather} px</td>
          </tr>
        </tbody>
      </table>

      <div class={styles.downloadButtonGroup} hidden={nothingLeft}>
        <button
          type="button"
          class={styles.downloadCtaBtn}
          data-action="download-result"
          name="Download transparent image"
          aria-label="Download transparent image"
          onClick={() => void bgRemover.downloadResult('original')}
          disabled={bgRemover.phase === 'running'}
        >
          <span>⬇️</span>
          <span>
            Download {res.outputFormat.toUpperCase()} ({res.outputWidth} × {res.outputHeight})
          </span>
        </button>
        <button
          type="button"
          class={styles.downloadFastBtn}
          data-action="download-fast"
          name="Download Web Fast (500px)"
          onClick={() => void bgRemover.downloadResult('fast')}
          disabled={bgRemover.phase === 'running'}
        >
          <span>⚡</span>
          <span>Download small copy (500 px)</span>
        </button>
      </div>
    </div>
  );
}

function ReadyCockpit({ bgRemover }: { bgRemover: UseImageBackgroundRemoverReturn }) {
  const hasFile = !!bgRemover.file;

  return (
    <div class={styles.previewCockpitCard} data-bg-ready-panel="">
      <div data-primary-result="" class="visually-hidden">
        <output>
          {hasFile
            ? `${bgRemover.file?.name.replace(/\.[^.]+$/, '') ?? 'sample'}-no-bg.${bgRemover.outputFormat}`
            : ''}
        </output>
      </div>
      <div
        class={styles.statusBanner}
        style={{
          background: hasFile ? 'var(--color-bg)' : 'transparent',
          color: 'var(--color-text)',
          borderColor: hasFile ? 'var(--color-border)' : 'transparent',
        }}
      >
        <span>{hasFile ? '✓ Ready to Remove' : '⏳ Awaiting Image'}</span>
      </div>

      <div class={styles.previewThumbContainer}>
        {hasFile && bgRemover.imageSrc ? (
          <div
            role="presentation"
            aria-hidden="true"
            style={{
              width: '100%',
              height: '100%',
              backgroundImage: `url(${bgRemover.imageSrc})`,
              backgroundSize: 'contain',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          />
        ) : (
          <div
            style={{
              color: 'var(--color-text-muted)',
              fontSize: fs(11),
            }}
          >
            Awaiting Image
          </div>
        )}
      </div>

      <table class={styles.metricsTable} aria-label="Target Cutout Specifications">
        <tbody>
          <tr>
            <td class={styles.metricKey}>Source Size</td>
            <td class={styles.metricVal}>
              {hasFile ? formatImageBytes(bgRemover.file?.size ?? 0) : '—'}
            </td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Output Format</td>
            <td class={styles.metricVal}>{hasFile ? bgRemover.outputFormat.toUpperCase() : '—'}</td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Source Dims</td>
            <td class={styles.metricVal}>
              {hasFile ? `${bgRemover.sourceDims.width} × ${bgRemover.sourceDims.height} px` : '—'}
            </td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Tolerance</td>
            <td class={styles.metricVal}>{hasFile ? `${bgRemover.tolerance}%` : '—'}</td>
          </tr>
          <tr>
            <td class={styles.metricKey}>Edge Feather</td>
            <td class={styles.metricVal}>{hasFile ? `${bgRemover.feather} px` : '—'}</td>
          </tr>
        </tbody>
      </table>

      <div class={styles.trustBadge}>
        <span>🔒</span>
        <span>100% In-Browser. No Files Uploaded.</span>
      </div>

      <button
        type="button"
        class={styles.downloadCtaBtn}
        data-action="download-result"
        name="Download transparent image"
        onClick={() => void bgRemover.executeRemoveBackgroundAndDownload()}
        disabled={
          bgRemover.phase === 'running' ||
          bgRemover.phase === 'error' ||
          !hasFile ||
          !!bgRemover.error
        }
      >
        <span>⬇️</span>
        <span>Download transparent image</span>
      </button>
    </div>
  );
}

function ErrorCallout({
  preset: _preset,
  bgRemover,
}: {
  preset: ResolvedPreset;
  bgRemover: UseImageBackgroundRemoverReturn;
}) {
  if (!bgRemover.error) return null;
  const msg = resolveImageErrorMessage(
    bgRemover.error,
    bgRemover.file?.name ?? bgRemover.invalidFile?.name,
  );
  const detailMsg =
    typeof bgRemover.error.details?.message === 'string'
      ? (bgRemover.error.details.message as string)
      : '';

  const isModelOrNetwork =
    detailMsg.includes('model') ||
    detailMsg.includes('fetch') ||
    detailMsg.includes('network') ||
    detailMsg.includes('Failed to fetch');

  // A file that cannot be opened is not helped by another mode or a retry.
  if (!bgRemover.file)
    return (
      <div class={styles.errorContainer} data-bg-error="">
        <InlineAlert tone="danger" role="alert">
          {msg}
        </InlineAlert>
      </div>
    );

  return (
    <div class={styles.errorContainer} data-bg-error="">
      <InlineAlert tone="danger" role="alert">
        {msg}
      </InlineAlert>
      <div
        style={{
          fontSize: fs(11),
          color: 'var(--color-text-muted)',
          margin: '6px 0 8px 0',
          lineHeight: '1.4',
        }}
      >
        {isModelOrNetwork ? (
          <div>
            <strong>Why this happened:</strong> The AI model could not be loaded from the network.
            <div style={{ marginTop: '2px' }}>
              Check your internet connection, or switch to <strong>Portrait Mode</strong> below for
              instant 100% offline processing.
            </div>
          </div>
        ) : (
          <div>
            <strong>Suggestion:</strong> Universal AI cutout works best with a clear subject
            (person, product, pet, or object). If image is ultra-high resolution (&gt;16MP), reduce
            dimensions and retry.
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {bgRemover.removalMode === 'universal' && (
          <button
            type="button"
            class={styles.downloadCtaBtn}
            style={{ flex: 1, minWidth: '150px', background: 'var(--color-bg-secondary, #334155)' }}
            onClick={() => {
              bgRemover.setRemovalMode('portrait');
              void bgRemover.executeRemoveBackground();
            }}
          >
            <span>👤</span>
            <span>Use Portrait Mode</span>
          </button>
        )}
        <button
          type="button"
          class={styles.downloadCtaBtn}
          style={{ flex: 1, minWidth: '130px' }}
          data-action="download-result"
          name="Retry background removal"
          onClick={() => void bgRemover.executeRemoveBackground()}
          disabled={bgRemover.phase === 'running'}
        >
          <span>🔄</span>
          <span>Retry</span>
        </button>
      </div>
    </div>
  );
}

function HiddenMetricsDl({ bgRemover }: { bgRemover: UseImageBackgroundRemoverReturn }) {
  const res = bgRemover.result;
  const formatName = res ? res.outputFormat : bgRemover.outputFormat;

  return (
    <dl class="visually-hidden">
      <div data-output="fileName">
        <dt>Output file</dt>
        <dd>{res ? res.fileName : ''}</dd>
      </div>
      <div data-output="outputFormat">
        <dt>Format</dt>
        <dd>{formatName}</dd>
      </div>
      <div data-output="outputFileSize">
        <dt>Cutout size</dt>
        <dd data-raw-value={res ? res.outputFileSize : undefined}>
          {res ? formatImageBytes(res.outputFileSize) : ''}
        </dd>
      </div>
      <div data-output="originalFileSize">
        <dt>Original size</dt>
        <dd data-raw-value={res ? res.originalFileSize : undefined}>
          {res ? formatImageBytes(res.originalFileSize) : ''}
        </dd>
      </div>
      <div data-output="outputWidth">
        <dt>Width</dt>
        <dd>{res ? res.outputWidth : bgRemover.sourceDims.width}</dd>
      </div>
      <div data-output="outputHeight">
        <dt>Height</dt>
        <dd>{res ? res.outputHeight : bgRemover.sourceDims.height}</dd>
      </div>
      <div data-output="tolerance">
        <dt>Tolerance</dt>
        <dd>{res ? `${res.tolerance}%` : `${bgRemover.tolerance}%`}</dd>
      </div>
      <div data-output="feather">
        <dt>Feather</dt>
        <dd>{res ? `${res.feather} px` : `${bgRemover.feather} px`}</dd>
      </div>
    </dl>
  );
}

export function ImageBackgroundRemoverResult({
  idPrefix: _idPrefix,
  preset,
  bgRemover,
}: ImageBackgroundRemoverResultProps) {
  const hasResult = !bgRemover.error && !!bgRemover.result && !!bgRemover.resultUrl;
  const isError = !!bgRemover.error;

  return (
    <aside class={styles.resultPanel} aria-label="Cutout Specs and Results">
      {isError ? (
        <ErrorCallout preset={preset} bgRemover={bgRemover} />
      ) : hasResult ? (
        <ResultCockpit bgRemover={bgRemover} />
      ) : (
        <ReadyCockpit bgRemover={bgRemover} />
      )}

      <HiddenMetricsDl bgRemover={bgRemover} />
    </aside>
  );
}
