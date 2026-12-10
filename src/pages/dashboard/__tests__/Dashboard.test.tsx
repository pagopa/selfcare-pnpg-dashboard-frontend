import { render, screen } from '@testing-library/react';
import { createMemoryHistory } from 'history';
import { Provider } from 'react-redux';
import { Route, Routes } from 'react-router';
import Router from '../../../utils/HistoryRouter';
import { verifyMockExecution as verifySelectedPartyMockExecution } from '../../../decorators/__mocks__/withSelectedParty';
import { createStore } from '../../../redux/store';
import Dashboard from '../Dashboard';
import { ENV } from '../../../utils/env';

vi.mock('../../../decorators/withSelectedParty');

vi.mock('../../../microcomponents/users/RemoteRoutingUsers', () => ({
  default: () => <div data-testid="mock-routing-users" />,
}));

vi.mock('../../../microcomponents/groups/RemoteRoutingGroups', () => ({
  default: () => <div data-testid="mock-routing-groups" />,
}));

vi.mock('../../dashboardOverview/DashboardOverview', () => ({
  default: () => <div data-testid="mock-overview" />,
}));

const renderDashboard = (
  injectedStore?: ReturnType<typeof createStore>,
  injectedHistory?: ReturnType<typeof createMemoryHistory>
) => {
  const store = injectedStore ?? createStore();
  const history =
    injectedHistory ?? createMemoryHistory({ initialEntries: ['/dashboard/test-party'] });
  render(
    <Router history={history}>
      <Provider store={store}>
        <Routes>
          <Route path={`${ENV.ROUTES.OVERVIEW}/*`} element={<Dashboard />} />
        </Routes>
      </Provider>
    </Router>
  );
  return { store, history };
};

test('Test rendering', () => {
  const { store } = renderDashboard();
  verifySelectedPartyMockExecution(store.getState());
});

test.each([
  ['', 'mock-overview'],
  ['/users', 'mock-routing-users'],
  ['/users/user-id', 'mock-routing-users'],
  ['/groups', 'mock-routing-groups'],
  ['/groups/group-id', 'mock-routing-groups'],
])('renders the dashboard content at %s under the host route', async (suffix, testId) => {
  renderDashboard(
    undefined,
    createMemoryHistory({ initialEntries: [`/dashboard/test-party${suffix}`] })
  );

  expect(await screen.findByTestId(testId)).toBeInTheDocument();
  if (suffix) {
    expect(screen.queryByTestId('mock-overview')).not.toBeInTheDocument();
  }
});

test('redirects unknown dashboard paths to the overview', async () => {
  const { history } = renderDashboard(
    undefined,
    createMemoryHistory({ initialEntries: ['/dashboard/test-party/unknown'] })
  );

  expect(await screen.findByTestId('mock-overview')).toBeInTheDocument();
  expect(history.location.pathname).toBe('/dashboard/test-party');
});
