import { createBrowserRouter, Navigate } from 'react-router-dom';
import LoginPage from '@/pages/LoginPage';
import MallPage from '@/pages/MallPage';
import ProductDetailPage from '@/pages/ProductDetailPage';
import PointsPage from '@/pages/PointsPage';
import OrderPage from '@/pages/OrderPage';
import PayRedirectPage from '@/pages/PayRedirectPage';
import PayResultPage from '@/pages/PayResultPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/mall',
    element: <MallPage />,
  },
  {
    path: '/mall/product/:goodsId',
    element: <ProductDetailPage />,
  },
  {
    path: '/points',
    element: <PointsPage />,
  },
  {
    path: '/orders',
    element: <OrderPage />,
  },
  {
    path: '/pay/redirect',
    element: <PayRedirectPage />,
  },
  {
    path: '/pay/result',
    element: <PayResultPage />,
  },
  {
    path: '*',
    element: <Navigate to="/login" replace />,
  },
]);

export default router;
