// --- Libraries
import { useEffect, useMemo } from "react";

// --- Utils
import { cn } from "@utils/cn";

// --- Local Files
import { useAppDispatch, useAppSelector } from "@app/hooks";
import { fetchProductsByCategory } from "@features/products/productsSlice";

// --- Local Components
import SpecialOfferCard from "@pages/home/special-offers/components/SpecialOfferCard";
import Spinner from "@components/spinner/Spinner";
import ErrorHandler from "@components/error-handler/ErrorHandler";
import CustomTitle from "@components/custom-title/CustomTitle";

// --- Types
import type { ProductType } from "@/types/types";

type SpecialOffersProps = React.ComponentProps<"div"> & {
  excludeId?: string;
};

// --- Main Component
const SpecialOffers = ({ excludeId, className, ...rest }: SpecialOffersProps) => {
  // --- Fetch SpecialOffers
  const state = useAppSelector((state) => state.products);
  const { specialOffers, error } = state;

  const dispatch = useAppDispatch();

  const loading = state.categoryLoading["specialOffers"] ?? false;

  useEffect(() => {
    if (!loading && specialOffers.length === 0) {
      dispatch(fetchProductsByCategory("specialOffers"));
    }
  }, [dispatch, specialOffers.length, loading]);

  const displayProducts = useMemo(() => {
    return specialOffers.filter((item: ProductType) => item._id !== excludeId);
  }, [excludeId, specialOffers]);

  // --- Return JSX
  return (
    <div className={cn("mt-24 mb-10", className)} {...rest}>
      <CustomTitle title="Massive Deals Today – Only For 24 Hours" offer={true} className="mb-10" />

      {loading && (
        <div className="flex items-center justify-center my-5">
          <Spinner />
        </div>
      )}

      {!loading && error && (
        <div className="flex items-center justify-center my-5">
          <ErrorHandler error={error} />
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {displayProducts.map((specialOffer: ProductType) => (
            <SpecialOfferCard
              key={specialOffer._id}
              specialOffer={specialOffer}
              isOdd={displayProducts.length % 2 !== 0}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default SpecialOffers;
