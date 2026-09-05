package com.mintplus.view.Products;

import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.core.view.ViewCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.gson.Gson;
import com.mintplus.R;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.data.viewmodel.HomeViewModel;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Products.adapter.ProductAdapter;

import java.util.ArrayList;

import butterknife.BindView;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;


@AndroidEntryPoint
public class ExploreProducts extends Fragment implements onTopsellingClick, View.OnClickListener {

    private HomeViewModel mHomeViewModel;
    private ProductAdapter mProductDetailAdapter;
    private MintDatabase mMintDatabase;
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
        mMintDatabase = MintDatabase.getInstance(getContext());

        String aCategoryId = null;
        if (getArguments() != null) {
            aCategoryId = String.valueOf(getArguments().getInt("CategoryId", 0));
        }
        mProductsRecyclerview.setLayoutManager(new GridLayoutManager(getActivity(), 2));
        mProductDetailAdapter = new ProductAdapter(mTopProductsList, ExploreProducts.this);
        mProductsRecyclerview.setAdapter(mProductDetailAdapter);
        ViewCompat.setNestedScrollingEnabled(mProductsRecyclerview, false);
        LoadProductList();
        listenForData(aCategoryId);

        ShowcartDetailsView();
    }

    private void ShowcartDetailsView() {
        View aIncludeSnackbar = getView().findViewById(R.id.includelayout);
        if (mMintDatabase.mCartDao().getCartItems() == 0)
            aIncludeSnackbar.setVisibility(View.GONE);
        else
            aIncludeSnackbar.setVisibility(View.VISIBLE);

        AppCompatTextView aCartItems = getView().findViewById(R.id.itemstitle);
        AppCompatTextView aCartPrice = getView().findViewById(R.id.cartpricelabel);
        AppCompatTextView aViewCart = getView().findViewById(R.id.viewcart);
        aCartItems.setText(mMintDatabase.mCartDao().getCartItems() + " Items");
        aCartPrice.setText("\u20b9" + String.format("%.02f", mMintDatabase.mCartDao().getTotalProductPrice()));
    }

    private void listenForData(String aCategoryId) {
        CommonRequest aRequest = new CommonRequest();
        aRequest.VendorID = "1";
        aRequest.Type = "2";
        aRequest.CategoryId = aCategoryId;
        mHomeViewModel.getTopSellingProducts(aRequest);
    }

    private void LoadProductList() {
        mHomeViewModel.mAllProductsLiveData.observe(getViewLifecycleOwner(), alltopProductsResponse -> {
            if (Utils.isSuccess(alltopProductsResponse.ServerMsg)) {
                mTopProductsList.clear();
                mTopProductsList.addAll(alltopProductsResponse.ProductsList);
                if (mMintDatabase.mCartDao().getCartCount() > 0) {
                    for (ProductsList aModel : mMintDatabase.mCartDao().getAllproducts()
                    ) {
                        for (int a = 0; a < mTopProductsList.size(); a++) {
                            if (mTopProductsList.get(a).ProductID == aModel.ProductID) {
                                mTopProductsList.get(a).SelectedQuantity = aModel.SelectedQuantity;
                            } else {
                                if (TextUtils.isEmpty(mTopProductsList.get(a).SelectedQuantity)) {
                                    mTopProductsList.get(a).SelectedQuantity = "0";
                                }
                            }
                        }
                    }
                }
                for (int a = 0; a < mTopProductsList.size(); a++) {
                    if (AppConstants.mFavouritesID.size() > 0) {
                        String aId = String.valueOf(mTopProductsList.get(a).ProductID);
                        if (AppConstants.mFavouritesID.contains(aId)) {
                            mTopProductsList.get(a).Favourite = "1";
                        }
                    }
                }

                if (mTopProductsList.size() > 0) {
                    mProductDetailAdapter.notifyDataSetChanged();
                }
            }
        });

    }

    @Override
    public void onTopsellingClick(int aPosition, int aType, int aQuantity) {
        if (aType == 1) {
            if (Utils.isEmpty(mTopProductsList.get(aPosition).SelectedQuantity)) {
                mTopProductsList.get(aPosition).SelectedQuantity = "1";
                mProductDetailAdapter.notifyDataSetChanged();
            } else {
                if (Integer.parseInt(mTopProductsList.get(aPosition).quantity) > Integer.parseInt(mTopProductsList.get(aPosition).SelectedQuantity)) {
                    if (Utils.isEmpty(mTopProductsList.get(aPosition).SelectedQuantity)) {
                        mTopProductsList.get(aPosition).SelectedQuantity = "1";
                    } else {
                        int aQuantityAvl = Integer.parseInt(mTopProductsList.get(aPosition).SelectedQuantity);
                        aQuantityAvl = aQuantityAvl + 1;
                        mTopProductsList.get(aPosition).SelectedQuantity = String.valueOf(aQuantityAvl);
                    }
                    mProductDetailAdapter.notifyDataSetChanged();
                } else
                    Utils.ShowSnackbar("Available quantity exceeds!", mParentLayout);
            }
            mMintDatabase.mCartDao().checkProductIDExist(mTopProductsList.get(aPosition));
            ShowcartDetailsView();
        } else if (aType == 2) {
            if (!TextUtils.isEmpty(mTopProductsList.get(aPosition).SelectedQuantity)) {
                if (!mTopProductsList.get(aPosition).SelectedQuantity.equalsIgnoreCase("0")) {
                    int aQuantityAvl = Integer.parseInt(mTopProductsList.get(aPosition).SelectedQuantity);
                    aQuantityAvl = aQuantityAvl - 1;
                    mTopProductsList.get(aPosition).SelectedQuantity = String.valueOf(aQuantityAvl);
                    mProductDetailAdapter.notifyDataSetChanged();
                }
            }
            mMintDatabase.mCartDao().checkProductIDExist(mTopProductsList.get(aPosition));
            ShowcartDetailsView();
        } else if (aType == 3) {
            Bundle aBundle = new Bundle();
            aBundle.putString("type", mTopProductsList.get(aPosition).productname);
            aBundle.putString("details", new Gson().toJson(mTopProductsList.get(aPosition)));
            Navigation.findNavController(getView()).navigate(R.id.action_ExploreProducts_to_ProductDetailFragment, aBundle);
        } else if (aType == 4) {
            if (!TextUtils.isEmpty(mTopProductsList.get(aPosition).Favourite)) {
                if (mTopProductsList.get(aPosition).Favourite.equalsIgnoreCase("0")) {
                    AppConstants.mFavouritesID.add(String.valueOf(mTopProductsList.get(aPosition).ProductID));
                    mTopProductsList.get(aPosition).Favourite = "1";
                } else {
                    String aProdId = String.valueOf(mTopProductsList.get(aPosition).ProductID);
                    AppConstants.mFavouritesID.remove(aProdId);
                    mTopProductsList.get(aPosition).Favourite = "0";
                }
            } else {
                AppConstants.mFavouritesID.add(String.valueOf(mTopProductsList.get(aPosition).ProductID));
                mTopProductsList.get(aPosition).Favourite = "1";
            }
            mProductDetailAdapter.notifyDataSetChanged();
        }
    }

    @OnClick(R.id.viewcart)
    public void onClick(View v) {
        Navigation.findNavController(getView()).navigate(R.id.action_ExploreProducts_to_CheckoutFragment);
    }
}
