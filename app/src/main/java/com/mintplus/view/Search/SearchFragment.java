package com.mintplus.view.Search;

import android.graphics.Color;
import android.graphics.PorterDuff;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.AutoCompleteTextView;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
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
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class SearchFragment extends Fragment implements onTopsellingClick {

    @BindView(R.id.productsrecyclerview)
    RecyclerView mProductListview;
    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    @BindView(R.id.productsearch)
    AutoCompleteTextView mProductsAutoTextview;
    @BindView(R.id.clean)
    AppCompatImageView mClearIcon;

    private ArrayList<ProductsList> mTopProductsList = new ArrayList<>();
    private HomeViewModel mHomeViewModel;
    private ProductAdapter mProductDetailAdapter;
    private MintDatabase mMintDatabase;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        mHomeViewModel = new ViewModelProvider(this).get(HomeViewModel.class);
        View aView = inflater.inflate(R.layout.fragment_search, container, false);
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
        mProductListview.setLayoutManager(new GridLayoutManager(getActivity(), 2));

        mHomeViewModel.getAllProductDetails();
        mProductsAutoTextview.setThreshold(2);
        mProductsAutoTextview.setOnItemClickListener((parent, view, position, id) -> {
            CommonRequest aRequest = new CommonRequest();
            aRequest.VendorID = "1";
            aRequest.Type = "4";
            aRequest.Keyword = parent.getItemAtPosition(position).toString();
            mHomeViewModel.getTopSellingProducts(aRequest);
        });
        mClearIcon.setColorFilter(Color.parseColor("#000000"), PorterDuff.Mode.SRC_ATOP);
        mClearIcon.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (mProductDetailAdapter!=null) {
                    mProductsAutoTextview.setText("");
                    mTopProductsList.clear();
                    mProductDetailAdapter.notifyDataSetChanged();
                }
            }
        });
        ListenforSearchData();
        ListenforProductDetails();
    }

    private void ListenforProductDetails() {
        mHomeViewModel.mProductsLiveData.observe(getViewLifecycleOwner(), allproductslist -> {
            if (Utils.isSuccess(allproductslist.ServerMsg)) {
                ArrayList<String> aProductName = new ArrayList<>();
                for (ProductsList aModel : allproductslist.ProductsList
                ) {
                    aProductName.add(aModel.productname);
                }
                mProductsAutoTextview.setAdapter(new ArrayAdapter<String>(getActivity(), android.R.layout.simple_list_item_1, aProductName));
            }
        });
    }

    private void ListenforSearchData() {
        mHomeViewModel.mAllProductsLiveData.observe(getViewLifecycleOwner(), alltopProductsResponse -> {
            if (Utils.isSuccess(alltopProductsResponse.ServerMsg)) {
                mTopProductsList.clear();
                mTopProductsList.addAll(alltopProductsResponse.ProductsList);
                mProductDetailAdapter = new ProductAdapter(mTopProductsList, SearchFragment.this);
                mProductListview.setAdapter(mProductDetailAdapter);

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
        } else if (aType == 3) {
            Bundle aBundle = new Bundle();
            aBundle.putString("type", mTopProductsList.get(aPosition).productname);
            aBundle.putString("details", new Gson().toJson(mTopProductsList.get(aPosition)));
            Navigation.findNavController(getView()).navigate(R.id.action_SearchFragment_to_ProductDetailFragment, aBundle);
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


//  if (Utils.isEmpty(newText)) {
//        mTopProductsList.clear();
//        mProductDetailAdapter.notifyDataSetChanged();
//    }
}
