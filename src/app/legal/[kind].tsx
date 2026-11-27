import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { fillTemplate } from '@/core/config';
import { LegalScreen } from '@/core/legal/LegalScreen';
import { isLegalKind, legalCopy, legalDocuments } from '@/product/config/legal';

/** Reachable at any time (outside the gated groups): the paywall links here. */
export default function LegalRoute() {
  const router = useRouter();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  if (!isLegalKind(kind)) return <Redirect href="/" />;
  return (
    <LegalScreen
      document={legalDocuments[kind]}
      updatedLabel={fillTemplate(legalCopy.updated, { date: legalDocuments[kind].updated })}
      closeLabel={legalCopy.close}
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
