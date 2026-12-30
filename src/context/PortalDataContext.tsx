import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NEWS_DATA, PUBLICATIONS_DATA, TARIFF_PARAMETERS } from '../data/lemigasData';
import { NEWS_DATA_EN, PUBLICATIONS_DATA_EN, TARIFF_PARAMETERS_EN } from '../data/lemigasDataEn';
import { NewsItem, PublicationItem, TestParameter } from '../types';
import {
  fetchPhpNews,
  fetchPhpPublications,
  fetchPhpTariffs,
  isPhpApiEnabled,
} from '../utils/phpApiService';

interface PortalDataContextValue {
  tariffs: TestParameter[];
  news: NewsItem[];
  publications: PublicationItem[];
  isLiveMysql: boolean;
  loading: boolean;
  refreshPortalData: () => Promise<void>;
  setLiveTariffs: React.Dispatch<React.SetStateAction<TestParameter[] | null>>;
  setLiveNews: React.Dispatch<React.SetStateAction<NewsItem[] | null>>;
  setLivePublications: React.Dispatch<React.SetStateAction<PublicationItem[] | null>>;
}

const PortalDataContext = createContext<PortalDataContextValue | undefined>(undefined);

export const PortalDataProvider: React.FC<{
  lang: 'ID' | 'EN';
  children: React.ReactNode;
}> = ({ lang, children }) => {
  const [liveTariffs, setLiveTariffs] = useState<TestParameter[] | null>(null);
  const [liveNews, setLiveNews] = useState<NewsItem[] | null>(null);
  const [livePublications, setLivePublications] = useState<PublicationItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshPortalData = useCallback(async () => {
    if (!isPhpApiEnabled) return;
    setLoading(true);
    try {
      const [tariffsRes, newsRes, pubsRes] = await Promise.allSettled([
        fetchPhpTariffs(),
        fetchPhpNews(),
        fetchPhpPublications(),
      ]);

      if (tariffsRes.status === 'fulfilled' && tariffsRes.value.length > 0) {
        setLiveTariffs(tariffsRes.value);
      }
      if (newsRes.status === 'fulfilled' && newsRes.value.length > 0) {
        setLiveNews(newsRes.value);
      }
      if (pubsRes.status === 'fulfilled' && pubsRes.value.length > 0) {
        setLivePublications(pubsRes.value);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortalData();
  }, [refreshPortalData]);

  const isEn = lang === 'EN';

  const tariffs =
    liveTariffs && liveTariffs.length > 0
      ? liveTariffs
      : isEn
      ? TARIFF_PARAMETERS_EN
      : TARIFF_PARAMETERS;

  const news =
    liveNews && liveNews.length > 0
      ? liveNews
      : isEn
      ? NEWS_DATA_EN
      : NEWS_DATA;

  const publications =
    livePublications && livePublications.length > 0
      ? livePublications
      : isEn
      ? PUBLICATIONS_DATA_EN
      : PUBLICATIONS_DATA;

  return (
    <PortalDataContext.Provider
      value={{
        tariffs,
        news,
        publications,
        isLiveMysql: Boolean(isPhpApiEnabled && (liveTariffs || liveNews || livePublications)),
        loading,
        refreshPortalData,
        setLiveTariffs,
        setLiveNews,
        setLivePublications,
      }}
    >
      {children}
    </PortalDataContext.Provider>
  );
};

export function usePortalData(): PortalDataContextValue {
  const ctx = useContext(PortalDataContext);
  if (!ctx) {
    throw new Error('usePortalData must be used within a PortalDataProvider');
  }
  return ctx;
}
