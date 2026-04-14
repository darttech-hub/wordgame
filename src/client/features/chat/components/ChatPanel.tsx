import { useEffect, useRef, KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createChatStore } from '../createChatStore.js';
import type { ChatMessage } from '../../../../shared/chat.types.js';
import styles from './ChatPanel.module.css';

interface ChatPanelProps {
  namespace?: string;
  position?: 'bottom-right' | 'bottom-left';
  title?: string;
}

export function ChatPanel({
  namespace = '/chat',
  position = 'bottom-right',
  title = '채팅',
}: ChatPanelProps) {
  const useChatStore = createChatStore(namespace);
  const {
    messages,
    isOpen,
    isConnected,
    onlineCount,
    inputText,
    unreadCount,
    sendMessage,
    setInputText,
    togglePanel,
  } = useChatStore();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') sendMessage();
  };

  const positionClass = position === 'bottom-right' ? styles.bottomRight : styles.bottomLeft;

  return (
    <div className={`${styles.container} ${positionClass}`}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className={styles.panel}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: 'spring' as const, damping: 20, stiffness: 300 }}
          >
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                <span className={styles.dot} />
                <span className={styles.title}>{title}</span>
                <span className={styles.onlineCount}>{onlineCount}명 온라인</span>
              </div>
              <button className={styles.closeBtn} onClick={togglePanel} aria-label="채팅 닫기">
                ✕
              </button>
            </div>

            <div className={styles.messages}>
              {messages.map((msg: ChatMessage) => {
                const isSystem = msg.playerId === 'system';
                return (
                  <div key={msg.id} className={`${styles.message} ${isSystem ? styles.system : ''}`}>
                    {!isSystem && <span className={styles.sender}>{msg.playerName}</span>}
                    <span className={styles.text}>{msg.text}</span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className={styles.inputRow}>
              <input
                className={styles.input}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isConnected ? '메시지 입력...' : '연결 중...'}
                disabled={!isConnected}
                maxLength={200}
              />
              <button
                className={styles.sendBtn}
                onClick={sendMessage}
                disabled={!isConnected || !inputText.trim()}
              >
                전송
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        className={styles.toggleBtn}
        onClick={togglePanel}
        whileTap={{ scale: 0.9 }}
        aria-label="채팅 토글"
      >
        💬
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              className={styles.badge}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring' as const, damping: 15, stiffness: 400 }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
