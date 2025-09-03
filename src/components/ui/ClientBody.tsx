'use client';

import { useEffect, useRef, useState } from 'react';

interface ClientBodyProps {
  children: React.ReactNode;
  className?: string;
}

export default function ClientBody({ children, className = '' }: ClientBodyProps) {
  const [isClient, setIsClient] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsClient(true);
    
    // bodyタグの属性をクリーンアップ
    const cleanupAttributes = () => {
      const body = document.body;
      if (body) {
        // ブラウザ拡張などで追加される可能性のある属性を削除
        const attributesToRemove = [
          'cz-shortcut-listen',
          'data-new-gr-c-s-check-loaded',
          'data-gr-ext-installed',
          'data-gramm',
          'data-gramm_editor',
          'data-gramm_id'
        ];
        
        attributesToRemove.forEach(attr => {
          if (body.hasAttribute(attr)) {
            body.removeAttribute(attr);
          }
        });
      }
    };

    // 初期クリーンアップ
    cleanupAttributes();
    
    // MutationObserverで属性の変更を監視
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.target === document.body) {
          cleanupAttributes();
        }
      });
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['cz-shortcut-listen', 'data-new-gr-c-s-check-loaded', 'data-gr-ext-installed']
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  // クライアントサイドでのみレンダリング
  if (!isClient) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  return (
    <div ref={bodyRef} className={className}>
      {children}
    </div>
  );
}
