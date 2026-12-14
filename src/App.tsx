import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type { CatalogProduct, GatewaySession, OrderDetail, RecentDelivery } from './types';
import { apiFetch } from './utils/api';
import { isSoundMuted, setSoundMuted } from './utils/sound';
import { type AppRoute, LayoutChrome } from './components/LayoutChrome';
import { CatalogHome } from './components/CatalogHome';
import { CheckoutView, PackageDetailView, PaymentTransferView } from './components/PackageAndCheckout';
import { DynamicsHub } from './components/DynamicsHub';
import { OrdersAndResultView, RedeemStoreView } from './components/RedeemAndOrders';
import { SupportLegalView } from './components/SupportLegal';
import { AdminPanel } from './components/AdminPanel';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [isDark, setIsDark] = useState(true);
  const [isMuted, setIsMuted] = useState(isSoundMuted());

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [deliveries, setDeliveries] = useState<RecentDelivery[]>([]);
  const [defaultGateway, setDefaultGateway] = useState<'wompi' | 'bold'>('wompi');
  const [activeDiscountPct, setActiveDiscountPct] = useState(0);

  // Flujo de compra activo
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [verifiedPlayer, setVerifiedPlayer] = useState<{ playerId: string; nick: string } | null>(null);
  const [activePayment, setActivePayment] = useState<{
    order: OrderDetail;
    mode: 'A' | 'B';
    gateway?: GatewaySession;
    breb?: { key: string; qrDataUrl: string; amountCop: number; expiresAt: string };
  } | null>(null);
  const [resultOrderRef, setResultOrderRef] = useState<string | null>(null);

  // Token Admin estrictamente en memoria React (nunca en localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const refreshDeliveries = useCallback(async () => {
    const feedRes = await apiFetch<{ deliveries: RecentDelivery[] }>('/api/recent-deliveries');
    if (feedRes.ok) {
      setDeliveries(feedRes.data.deliveries || []);
    }
  }, []);

  const loadCatalogAndFeed = useCallback(async () => {
    setLoadingCatalog(true);
    const [catRes, feedRes, dynRes] = await Promise.all([
      apiFetch<{ products: CatalogProduct[]; config?: { paymentGateway?: 'wompi' | 'bold' } }>('/api/catalog'),
      apiFetch<{ deliveries: RecentDelivery[] }>('/api/recent-deliveries'),
      apiFetch<{ activeDiscountPct?: number }>('/api/dynamics/overview'),
    ]);

    if (catRes.ok) {
      setProducts(catRes.data.products || []);
      if (catRes.data.config?.paymentGateway) {
        setDefaultGateway(catRes.data.config.paymentGateway);
      }
    }
    if (feedRes.ok) {
      setDeliveries(feedRes.data.deliveries || []);
    }
    if (dynRes.ok) {
      setActiveDiscountPct(dynRes.data.activeDiscountPct || 0);
    }
    setLoadingCatalog(false);
  }, []);

  useEffect(() => {
    void loadCatalogAndFeed();
  }, [loadCatalogAndFeed]);

  useEffect(() => {
    const interval = setInterval(() => {
      void refreshDeliveries();
    }, 12000);
    const onFocus = () => void refreshDeliveries();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshDeliveries]);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    setSoundMuted(next);
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutChrome
        currentRoute={route}
        onNavigate={navigate}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
      >
        {route === 'home' && (
          <CatalogHome
            products={products}
            loading={loadingCatalog}
            deliveries={deliveries}
            onSelectProduct={(prod) => {
              setSelectedProduct(prod);
              setVerifiedPlayer(null);
              navigate('package');
            }}
            onGoDynamics={() => navigate('dynamics')}
          />
        )}

        {route === 'package' && selectedProduct && (
          <PackageDetailView
            product={selectedProduct}
            onBack={() => navigate('home')}
            onContinueToCheckout={(playerId, nick) => {
              setVerifiedPlayer({ playerId, nick });
              navigate('checkout');
            }}
          />
        )}

        {route === 'checkout' && selectedProduct && verifiedPlayer && (
          <CheckoutView
            product={selectedProduct}
            playerId={verifiedPlayer.playerId}
            nickVerificado={verifiedPlayer.nick}
            activeDiscountPct={activeDiscountPct}
            defaultGateway={defaultGateway}
            onBack={() => navigate('package')}
            onOrderCreated={(payload) => {
              setActivePayment(payload);
              navigate('transfer');
            }}
          />
        )}

        {route === 'transfer' && activePayment && (
          <PaymentTransferView
            order={activePayment.order}
            mode={activePayment.mode}
            gateway={activePayment.gateway}
            breb={activePayment.breb}
            onComplete={(orderRef) => {
              setResultOrderRef(orderRef);
              void refreshDeliveries();
              navigate('result');
            }}
          />
        )}

        {route === 'dynamics' && (
          <DynamicsHub
            onGoRedeem={() => navigate('redeem')}
            onGoSupportRaffle={() => navigate('support')}
          />
        )}

        {route === 'redeem' && (
          <RedeemStoreView
            products={products}
            onRedeemed={(orderRef) => {
              setResultOrderRef(orderRef);
              void refreshDeliveries();
              navigate('result');
            }}
          />
        )}

        {(route === 'orders' || route === 'result') && (
          <OrdersAndResultView
            initialOrderRef={route === 'result' ? resultOrderRef : null}
            onGoCatalog={() => navigate('home')}
          />
        )}

        {route === 'support' && <SupportLegalView />}

        {route === 'admin' && (
          <AdminPanel
            adminToken={adminToken}
            onSetAdminToken={setAdminToken}
            onCatalogUpdated={() => void loadCatalogAndFeed()}
          />
        )}
      </LayoutChrome>
    </MotionConfig>
  );
}
