import { Grid, Box, useTheme, Drawer, Button } from '@mui/material';
import { useMemo, useState } from 'react';
import { Route, Routes } from 'react-router';
import { useStore } from 'react-redux';
import { useTranslation } from 'react-i18next';
import DehazeIcon from '@mui/icons-material/Dehaze';
import withSelectedParty from '../../decorators/withSelectedParty';
import withProductRolesMap from '../../decorators/withProductsRolesMap';
import withSelectedProduct from '../../decorators/withSelectedPartyProduct';
import withSelectedProductRoles from '../../decorators/withSelectedPartyProductAndRoles';
import { Party } from '../../model/Party';
import { buildProductsMap, Product, ProductsMap } from '../../model/Product';
import { useAppSelector } from '../../redux/hooks';
import { partiesSelectors } from '../../redux/slices/partiesSlice';
import { DASHBOARD_ROUTES, RouteConfig, RoutesObject } from '../../routes';
import { ENV } from '../../utils/env';
import RemoteRoutingUsers from '../../microcomponents/users/RemoteRoutingUsers';
import RemoteRoutingGroups from '../../microcomponents/groups/RemoteRoutingGroups';
import { useIsMobile } from '../../hooks/useIsMobile';
import { history as dashboardHistory } from '../../utils/history';
import DashboardSideMenu from './components/dashboardSideMenu/DashboardSideMenu';

export type DashboardPageProps = {
  party: Party;
  products: Array<Product>;
  activeProducts: Array<Product>;
  productsMap: ProductsMap;
};

export type DashboardDecoratorsType = {
  withProductRolesMap: (WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>;
  withSelectedProduct: (WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>;
  withSelectedProductRoles: (
    WrappedComponent: React.ComponentType<any>
  ) => React.ComponentType<any>;
};

const reduceDecorators = (
  decorators: DashboardDecoratorsType,
  route: RouteConfig
): ((WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>) =>
  ['withProductRolesMap', 'withSelectedProductRoles', 'withSelectedProduct'].reduce(
    (out, decorator) =>
      (route as any)[decorator]
        ? (WrappedComponent: React.ComponentType<any>) =>
            (decorators as any)[decorator](out(WrappedComponent))
        : out,
    (WrappedComponent: React.ComponentType<any>) => WrappedComponent
  );

const getRelativeRoutePath = (path: string): string =>
  path === ENV.ROUTES.OVERVIEW
    ? ''
    : path.startsWith(`${ENV.ROUTES.OVERVIEW}/`)
    ? path.slice(ENV.ROUTES.OVERVIEW.length + 1)
    : path;

export const buildRoutes = (
  party: Party,
  products: Array<Product>,
  activeProducts: Array<Product>,
  productsMap: ProductsMap,
  decorators: DashboardDecoratorsType,
  rs: RoutesObject
): Array<React.ReactElement> =>
  Object.values(rs).flatMap((route, i) => {
    const { path, exact, component: Component, subRoutes } = route;
    const relativePath = getRelativeRoutePath(path);
    const routeProps =
      path === ENV.ROUTES.OVERVIEW
        ? { index: true as const }
        : {
            path:
              exact === false && !relativePath.includes('*')
                ? `${relativePath.replace(/\/$/, '')}/*`
                : relativePath,
          };
    const decoratorResult = Component ? reduceDecorators(decorators, route) : undefined;
    const WrappedComponent = Component && decoratorResult ? decoratorResult(Component) : undefined;
    return [
      ...(WrappedComponent
        ? [
            <Route
              key={`${path}-${i}`}
              {...routeProps}
              element={
                <WrappedComponent
                  party={party}
                  products={products}
                  activeProducts={activeProducts}
                  productsMap={productsMap}
                />
              }
            />,
          ]
        : []),
      ...(subRoutes
        ? buildRoutes(party, products, activeProducts, productsMap, decorators, subRoutes)
        : []),
    ];
  });

// eslint-disable-next-line sonarjs/cognitive-complexity
const Dashboard = () => {
  const party = useAppSelector(partiesSelectors.selectPartySelected);
  const products = useAppSelector(partiesSelectors.selectPartySelectedProducts);
  const store = useStore();
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const isMobile = useIsMobile('lg');

  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeProducts: Array<Product> =
    useMemo(
      () =>
        products?.filter((p) =>
          party?.products.some(
            (ap) =>
              ap.productId === p.id &&
              ap.productOnBoardingStatus === 'ACTIVE' &&
              ap.authorized === true
          )
        ),
      [products, party]
    ) ?? [];
  const productsMap: ProductsMap =
    useMemo(() => buildProductsMap(products ?? []), [products]) ?? [];

  const decorators = { withProductRolesMap, withSelectedProduct, withSelectedProductRoles };

  return party && products ? (
    <Grid container item xs={12} sx={{ backgroundColor: 'background.paper' }}>
      {isMobile ? (
        <>
          <Button
            fullWidth
            disableRipple
            sx={{
              height: '59px',
              justifyContent: 'left',
              boxShadow:
                'rgba(0, 43, 85, 0.1) 0px 2px 4px -1px, rgba(0, 43, 85, 0.05) 0px 4px 5px !important',
            }}
            onClick={() => setDrawerOpen(true)}
          >
            <DehazeIcon sx={{ marginRight: 2 }} />
            {window.location.pathname.includes('users')
              ? t('overview.sideMenu.institutionManagement.referents.title')
              : window.location.pathname.includes('groups')
              ? t('overview.sideMenu.institutionManagement.groups.title')
              : t('overview.sideMenu.institutionManagement.overview.title')}
          </Button>
          <Grid>
            <Drawer
              open={drawerOpen}
              PaperProps={{
                sx: { width: '270px' },
              }}
              onClose={() => setDrawerOpen(false)}
            >
              <Grid item xs={2} component="nav" display="inline-grid">
                <DashboardSideMenu party={party} setDrawerOpen={setDrawerOpen} />
              </Grid>
            </Drawer>
          </Grid>
        </>
      ) : (
        <Grid component="nav" item xs={2}>
          <Box>
            <DashboardSideMenu party={party} setDrawerOpen={setDrawerOpen} />
          </Box>
        </Grid>
      )}
      <Grid
        item
        component="main"
        xs={12}
        lg={10}
        sx={{ backgroundColor: '#F5F6F7' }}
        display="flex"
        pb={8}
      >
        <Routes>
          <Route
            path={`${getRelativeRoutePath(ENV.ROUTES.USERS)}/*`}
            element={
              <RemoteRoutingUsers
                party={party}
                products={products}
                activeProducts={activeProducts}
                productsMap={productsMap}
                history={dashboardHistory}
                store={store}
                theme={theme}
                i18n={i18n}
                decorators={decorators}
              />
            }
          />
          <Route
            path={`${getRelativeRoutePath(ENV.ROUTES.GROUPS)}/*`}
            element={
              <RemoteRoutingGroups
                party={party}
                products={products}
                activeProducts={activeProducts}
                productsMap={productsMap}
                history={dashboardHistory}
                store={store}
                theme={theme}
                i18n={i18n}
                decorators={decorators}
              />
            }
          />
          {buildRoutes(party, products, activeProducts, productsMap, decorators, DASHBOARD_ROUTES)}
        </Routes>
      </Grid>
    </Grid>
  ) : (
    <> </>
  );
};

export default withSelectedParty(Dashboard);
