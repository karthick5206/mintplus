package com.mintplus.view.AccountSetting;

import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.view.ViewCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.mintplus.R;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.data.viewmodel.HomeViewModel;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.AccountSetting.adapter.WishlistProductAdapter;
import com.mintplus.view.Products.ExploreProducts;
import com.mintplus.view.Products.adapter.ProductAdapter;

import java.util.ArrayList;

import butterknife.BindView;
import butterknife.ButterKnife;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class WishListFragment extends Fragment  {

    private HomeViewModel mHomeViewModel;
    private WishlistProductAdapter mWishlistProductAdapter;
    private ArrayList<ProductsList> mTopProductsList = new ArrayList<>();

    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    @BindView(R.id.productsrecyclerview)
    RecyclerView mProductsRecyclerview;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_exploreproducts, container, false);
        mHomeViewModel = new ViewModelProvider(this).get(HomeViewModel.class);
        ButterKnife.bind(this, aView);
        return aView;
    }


    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        mProductsRecyclerview.setLayoutManager(new GridLayoutManager(getActivity(), 2));
        mWishlistProductAdapter = new WishlistProductAdapter(mTopProductsList);
        mProductsRecyclerview.setAdapter(mWishlistProductAdapter);
        ViewCompat.setNestedScrollingEnabled(mProductsRecyclerview, false);
        LoadProductList();
        listenForData();
    }

    private void listenForData() {
        CommonRequest aRequest = new CommonRequest();
        aRequest.VendorID = "1";
        aRequest.Type = "3";
        aRequest.ProductId=TextUtils.join(",",AppConstants.mFavouritesID);
        mHomeViewModel.getTopSellingProducts(aRequest);
    }

    private void LoadProductList() {
        mHomeViewModel.mAllProductsLiveData.observe(getViewLifecycleOwner(), alltopProductsResponse -> {
            if (Utils.isSuccess(alltopProductsResponse.ServerMsg)) {
                mTopProductsList.clear();
                mTopProductsList.addAll(alltopProductsResponse.ProductsList);
                for (int a = 0; a < mTopProductsList.size(); a++) {
                    if (AppConstants.mFavouritesID.size()>0) {
                        String aId= String.valueOf(mTopProductsList.get(a).ProductID);
                        if (AppConstants.mFavouritesID.contains(aId)) {
                            mTopProductsList.get(a).Favourite ="1";
                        }
                    }
                }

                if (mTopProductsList.size() > 0) {
                    mWishlistProductAdapter.notifyDataSetChanged();
                }
            }
        });

    }
}
