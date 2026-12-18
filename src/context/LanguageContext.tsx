import React, { createContext, useContext } from 'react';

export type AppLanguage = 'ID' | 'EN';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
}

export const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ID',
  setLang: () => {}
});

export const useLanguage = () => useContext(LanguageContext);
