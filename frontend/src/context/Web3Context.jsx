import { BrowserProvider } from "ethers";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { EXPECTED_CHAIN_ID, GANACHE_RPC_URL } from "../config.js";

const Web3Context = createContext(null);

function hexChainId(chainId) {
  return "0x" + BigInt(chainId).toString(16);
}

export function Web3Provider({ children }) {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [error, setError] = useState(null);

  const refreshChain = useCallback(async () => {
    if (!window.ethereum) return;
    const cid = await window.ethereum.request({ method: "eth_chainId" });
    setChainId(BigInt(cid));
  }, []);

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;
    const onAccounts = (accs) => setAccount(accs[0] ?? null);
    const onChain = () => {
      refreshChain();
    };
    eth.on?.("accountsChanged", onAccounts);
    eth.on?.("chainChanged", onChain);
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, [refreshChain]);

  const connect = useCallback(async () => {
    setError(null);
    if (!window.ethereum) {
      setError("Install MetaMask to use TrustChain");
      return null;
    }
    const accs = await window.ethereum.request({ method: "eth_requestAccounts" });
    const addr = accs[0] ?? null;
    setAccount(addr);
    await refreshChain();
    return addr;
  }, [refreshChain]);

  const switchToGanache = useCallback(async () => {
    setError(null);
    if (!window.ethereum) {
      setError("MetaMask not found");
      return;
    }
    const hex = hexChainId(EXPECTED_CHAIN_ID);
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: hex }],
      });
    } catch (e) {
      if (e.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: hex,
              chainName: "Ganache Local",
              nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
              rpcUrls: [GANACHE_RPC_URL],
            },
          ],
        });
      } else {
        setError(e?.message || "Could not switch network");
      }
    }
    await refreshChain();
  }, [refreshChain]);

  const getSigner = useCallback(async () => {
    if (!window.ethereum) throw new Error("MetaMask not available");
    const provider = new BrowserProvider(window.ethereum);
    return provider.getSigner();
  }, []);

  const getProvider = useCallback(async () => {
    if (!window.ethereum) throw new Error("MetaMask not available");
    return new BrowserProvider(window.ethereum);
  }, []);

  const wrongNetwork = chainId != null && chainId !== EXPECTED_CHAIN_ID;

  const value = useMemo(
    () => ({
      account,
      chainId,
      wrongNetwork,
      expectedChainId: EXPECTED_CHAIN_ID,
      error,
      connect,
      switchToGanache,
      getSigner,
      getProvider,
      hasMetaMask: Boolean(typeof window !== "undefined" && window.ethereum),
    }),
    [account, chainId, wrongNetwork, error, connect, switchToGanache, getSigner, getProvider]
  );

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

export function useWeb3() {
  const ctx = useContext(Web3Context);
  if (!ctx) {
    throw new Error("useWeb3 must be used within Web3Provider");
  }
  return ctx;
}
