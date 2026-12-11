import { useEffect } from 'react';
import { useParams } from 'react-router';
import { useSelectedParty } from '../hooks/useSelectedParty';

type DashboardUrlParams = {
  partyId: string;
};

export default function withSelectedParty(
  WrappedComponent: React.ComponentType<any>
): React.ComponentType<any> {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';

  const ComponentWithSelectedParty = (props: any) => {
    const { fetchSelectedParty } = useSelectedParty();
    const { partyId } = useParams<DashboardUrlParams>();

    const doFetch = (): void => {
      if (!partyId) {
        throw new Error('Using withSelectedParty under a path without partyId');
      }
      fetchSelectedParty(partyId).catch((reason) => reason);
    };

    useEffect(() => {
      doFetch();
    }, [partyId]);
    return <WrappedComponent {...props} />;
  };

  // eslint-disable-next-line functional/immutable-data
  ComponentWithSelectedParty.displayName = `withSelectedParty(${displayName})`;

  return ComponentWithSelectedParty;
}
