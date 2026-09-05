package com.mintplus.view.Home;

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
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.denzcoskun.imageslider.ImageSlider;
import com.denzcoskun.imageslider.constants.ScaleTypes;
import com.denzcoskun.imageslider.models.SlideModel;
import com.google.gson.Gson;
import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.CategoryList;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.data.viewmodel.AccountViewModel;
import com.mintplus.data.viewmodel.HomeViewModel;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Home.adapter.AllCategoryAdapter;
import com.mintplus.view.Home.adapter.TopSellingAdapter;

import java.util.ArrayList;
import java.util.List;

import butterknife.BindView;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;
import io.reactivex.rxjava3.android.schedulers.AndroidSchedulers;
import io.reactivex.rxjava3.core.Completable;
import io.reactivex.rxjava3.schedulers.Schedulers;

@AndroidEntryPoint
public class HomeFragment extends Fragment implements View.OnClickListener, onCategoryClick, onTopsellingClick {

    private int[] images = {R.drawable.offerone,
            R.drawable.offertwo, R.drawable.offerthree};
    private HomeViewModel mHomeViewModel;
    private AccountViewModel mAccountViewModel;
    private ArrayList<CategoryList> mAllCategoryList = new ArrayList<>();
    private ArrayList<ProductsList> mTopProductsList = new ArrayList<>();

    @BindView(R.id.allcategoryexplore)
    AppCompatTextView mCategoryExploreAll;
    @BindView(R.id.categoryrecyclerview)
    RecyclerView mCategoryRecyclerview;
    @BindView(R.id.topsellingecyclerview)
    RecyclerView mTopsellingRecyclerview;
    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    private AllCategoryAdapter mAllCategoryAdapter;
    private TopSellingAdapter mTopSellingAdapter;
    private MintDatabase mMintDatabase;
    private ImageSlider mImgSlider;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_home, container, false);
        mHomeViewModel = new ViewModelProvider(this).get(HomeViewModel.class);
        mAccountViewModel = new ViewModelProvider(this).get(AccountViewModel.class);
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
        List<SlideModel> aSlideModel = new ArrayList<>();
        mImgSlider = getView().findViewById(R.id.image_slider);

        mCategoryRecyclerview.setLayoutManager(new GridLayoutManager(getActivity(), 4));
        mTopsellingRecyclerview.setLayoutManager(new LinearLayoutManager(getActivity(), LinearLayoutManager.HORIZONTAL, false));
        ViewCompat.setNestedScrollingEnabled(mTopsellingRecyclerview, false);
        LoadCategoryList();
        listenForData();
    }

    private void LoadCategoryList() {
        CommonRequest aRequest = new CommonRequest();
        aRequest.VendorID = "1";
        aRequest.Type = "1";
        aRequest.CustomerSK = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
        mHomeViewModel.getAllCategory(aRequest);
        aRequest.CategoryId = "1";
        mHomeViewModel.getTopSellingProducts(aRequest);
    }

    private void listenForData() {
        mHomeViewModel.mAllCategoryLiveData.observe(getViewLifecycleOwner(), categoryResponse -> {
            if (Utils.isSuccess(categoryResponse.ServerMsg)) {
                AppConstants.mMinOrder=categoryResponse.MinOrder;
                List<SlideModel> aSlideModel = new ArrayList<>();
                if (categoryResponse.OfferslidersImg.size()>0) {
                    for (int a=0;a<categoryResponse.OfferslidersImg.size();a++){
                        SlideModel aSlideModelONE=new SlideModel(categoryResponse.OfferslidersImg.get(a).SliderImage, ScaleTypes.CENTER_INSIDE);
                        aSlideModel.add(aSlideModelONE);
                    }
                }
               /* if (categoryResponse.Offersliders != null) {
                    if (!Utils.isEmpty(categoryResponse.Offersliders.offerimage1)) {
                        SlideModel aSlideModelONE=new SlideModel(categoryResponse.Offersliders.offerimage1, ScaleTypes.CENTER_INSIDE);
                        aSlideModel.add(aSlideModelONE);
                    }
                    if (!Utils.isEmpty(categoryResponse.Offersliders.offerimage2)) {
                        SlideModel aSlideModelTWO=new SlideModel(categoryResponse.Offersliders.offerimage2, ScaleTypes.CENTER_INSIDE);
                        aSlideModel.add(aSlideModelTWO);
                    }
                    if (!Utils.isEmpty(categoryResponse.Offersliders.offerimage3)) {
                        SlideModel aSlideModelTHREE=new SlideModel(categoryResponse.Offersliders.offerimage3, ScaleTypes.CENTER_INSIDE);
                        aSlideModel.add(aSlideModelTHREE);
                    }
                    if (!Utils.isEmpty(categoryResponse.Offersliders.offerimage4)) {
                        SlideModel aSlideModelFour=new SlideModel(categoryResponse.Offersliders.offerimage4, ScaleTypes.CENTER_INSIDE);
                        aSlideModel.add(aSlideModelFour);
                    }
                    if (!Utils.isEmpty(categoryResponse.Offersliders.offerimage5)) {
                        SlideModel aSlideModelFive=new SlideModel(categoryResponse.Offersliders.offerimage5, ScaleTypes.CENTER_INSIDE);
                        aSlideModel.add(aSlideModelFive);
                    }
                    if (!Utils.isEmpty(categoryResponse.Offersliders.offerimage6)) {
                        SlideModel aSlideModelSIX=new SlideModel(categoryResponse.Offersliders.offerimage6, ScaleTypes.CENTER_INSIDE);
                        aSlideModel.add(aSlideModelSIX);
                    }
                }*/
                mImgSlider.setImageList(aSlideModel);
                mImgSlider.startSliding(3000);

                if (categoryResponse.CategoryList != null) {
                    if (categoryResponse.isExpanded)
                        mCategoryExploreAll.setVisibility(View.VISIBLE);
                    else
                        mCategoryExploreAll.setVisibility(View.GONE);

                    mAllCategoryList.clear();
                    mAllCategoryList.addAll(categoryResponse.CategoryList);

                    if (categoryResponse.AddressList != null) {
                        if (categoryResponse.AddressList.size() > 0) {
                            PreferenceManager.getPrefInstance(getActivity()).saveCustomeraddress(new Gson().toJson(categoryResponse.AddressList.get(0)));
                        }else
                            PreferenceManager.getPrefInstance(getActivity()).saveCustomeraddress(null);
                    } else
                        PreferenceManager.getPrefInstance(getActivity()).saveCustomeraddress(null);
                    if (categoryResponse.ShopConfig != null)
                        PreferenceManager.getPrefInstance(getActivity()).saveShopConfigData(new Gson().toJson(categoryResponse.ShopConfig));
                    if (categoryResponse.CustomerData != null)
                        PreferenceManager.getPrefInstance(getActivity()).saveCustomerData(new Gson().toJson(categoryResponse.CustomerData));
                    if (categoryResponse.OrderStatus != null)
                        PreferenceManager.getPrefInstance(getActivity()).saveOrderStatusData(new Gson().toJson(categoryResponse.OrderStatus));
                    if (mAllCategoryList.size() > 0) {
                        mAllCategoryAdapter = new AllCategoryAdapter(mAllCategoryList, HomeFragment.this);
                        mCategoryRecyclerview.setAdapter(mAllCategoryAdapter);
                    }
                }
            }
        });

        mHomeViewModel.mAllProductsLiveData.observe(getViewLifecycleOwner(), alltopProductsResponse -> {
            if (Utils.isSuccess(alltopProductsResponse.ServerMsg)) {
                mTopProductsList.clear();
                mTopProductsList.addAll(alltopProductsResponse.ProductsList);
                if (mMintDatabase.mCartDao().getCartCount() > 0) {
                    for (int a = 0; a < mTopProductsList.size(); a++) {
                        for (ProductsList aModel : mMintDatabase.mCartDao().getAllproducts()
                        ) {
                            if (mTopProductsList.get(a).ProductID == aModel.ProductID) {
                                mTopProductsList.get(a).SelectedQuantity = aModel.SelectedQuantity;
                                break;
                            } else {
                                mTopProductsList.get(a).SelectedQuantity = "0";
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
                    mTopSellingAdapter = new TopSellingAdapter(mTopProductsList, HomeFragment.this);
                    mTopsellingRecyclerview.setAdapter(mTopSellingAdapter);
                }
            }
        });
    }

    @OnClick({R.id.allcategoryexplore})
    public void onClick(View v) {
        int aId = v.getId();
        Bundle aBundle = new Bundle();
        if (aId == R.id.allcategoryexplore) {
            Navigation.findNavController(getView()).navigate(R.id.action_HomeFragment_to_CategoryListFragment);
        }
    }

    @Override
    public void onCategoryClick(int aPosition) {
        if (mAllCategoryList.get(aPosition).productcount > 0) {
            Bundle aBundle = new Bundle();
            aBundle.putInt("CategoryId", mAllCategoryList.get(aPosition).ID);
            aBundle.putString("CategoryName", mAllCategoryList.get(aPosition).CategoryName);
            Navigation.findNavController(getView()).navigate(R.id.action_HomeFragment_to_exploreProducts, aBundle);
        } else
            Utils.ShowSnackbar("No products available for the category: " + mAllCategoryList.get(aPosition).CategoryName, mParentLayout);
    }

    @Override
    public void onTopsellingClick(int aPosition, int aType, int aQuantity) {
        if (aType == 1) {
            if (Utils.isEmpty(mTopProductsList.get(aPosition).SelectedQuantity)) {
                mTopProductsList.get(aPosition).SelectedQuantity = "1";
                mTopSellingAdapter.notifyDataSetChanged();
            } else {
                if (Integer.parseInt(mTopProductsList.get(aPosition).quantity) > Integer.parseInt(mTopProductsList.get(aPosition).SelectedQuantity)) {
                    if (Utils.isEmpty(mTopProductsList.get(aPosition).SelectedQuantity)) {
                        mTopProductsList.get(aPosition).SelectedQuantity = "1";
                    } else {
                        int aQuantityAvl = Integer.parseInt(mTopProductsList.get(aPosition).SelectedQuantity);
                        aQuantityAvl = aQuantityAvl + 1;
                        mTopProductsList.get(aPosition).SelectedQuantity = String.valueOf(aQuantityAvl);
                    }
                    mTopSellingAdapter.notifyDataSetChanged();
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
                    mTopSellingAdapter.notifyDataSetChanged();
                    if (mTopProductsList.get(aPosition).SelectedQuantity.equalsIgnoreCase("0")) {
                        Completable.fromAction(() -> mMintDatabase.mCartDao().DeleteCartProduct(mTopProductsList.get(aPosition)))
                                .observeOn(AndroidSchedulers.mainThread())
                                .subscribeOn(Schedulers.single())
                                .subscribe();
                    }
                }
            }
            mMintDatabase.mCartDao().checkProductIDExist(mTopProductsList.get(aPosition));
        } else if (aType == 3) {
            Bundle aBundle = new Bundle();
            aBundle.putString("type", mTopProductsList.get(aPosition).productname);
            aBundle.putString("details", new Gson().toJson(mTopProductsList.get(aPosition)));
            Navigation.findNavController(getView()).navigate(R.id.action_HomeFragment_to_ProductDetailFragment, aBundle);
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
            mTopSellingAdapter.notifyDataSetChanged();
        }
    }
}