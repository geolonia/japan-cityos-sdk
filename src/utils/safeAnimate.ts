type AnimatableMap = {
  isMoving(): boolean;
  stop(): unknown;
  on(type: 'movestart' | 'moveend', listener: () => void): unknown;
  off(type: 'movestart' | 'moveend', listener: () => void): unknown;
};

/**
 * 地図のアニメーションを実行し、完了を Promise で返す。
 * movestart より前の moveend と、移動中に発火した moveend は無視する。
 * @param map 対象の地図
 * @param animateFn easeTo / flyTo / jumpTo を呼び出す関数
 * @param opts.signal キャンセル用の AbortSignal。中断すると reject する
 */
export function safeAnimate(
  map: AnimatableMap,
  animateFn: () => void,
  opts?: { signal?: AbortSignal },
): Promise<void> {
  const signal = opts?.signal;

  return new Promise<void>((resolve, reject) => {
    const abortReason = () => signal?.reason ?? new DOMException('Aborted', 'AbortError');

    if (signal?.aborted) {
      reject(abortReason());
      return;
    }

    let started = false;

    const cleanup = () => {
      map.off('movestart', onMoveStart);
      map.off('moveend', onMoveEnd);
      signal?.removeEventListener('abort', onAbort);
    };

    const onMoveStart = () => {
      started = true;
    };

    const onMoveEnd = () => {
      if (!started || map.isMoving()) { return; }
      cleanup();
      resolve();
    };

    const onAbort = () => {
      // stop() は moveend を同期で発火するので、先にリスナーを外す
      cleanup();
      map.stop();
      reject(abortReason());
    };

    map.on('movestart', onMoveStart);
    map.on('moveend', onMoveEnd);
    signal?.addEventListener('abort', onAbort);

    try {
      animateFn();
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}
